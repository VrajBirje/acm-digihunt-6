import express from 'express';
import multer from 'multer';
import xlsx from 'xlsx';
import { db } from './firestore.js';

const upload = multer({ storage: multer.memoryStorage() });
export const importRouter = express.Router();

// GET /api/quizzes - Get all existing quiz IDs with metadata
importRouter.get('/quizzes', async (req, res) => {
  try {
    const quizzesRef = db().collection('quizzes');
    const snapshot = await quizzesRef.get();
    
    const quizzes = [];
    
    for (const doc of snapshot.docs) {
      const quizId = doc.id;
      
      // Get question count for this quiz
      const questionsSnapshot = await doc.ref.collection('questions').get();
      const questionCount = questionsSnapshot.size;
      
      // Get quiz metadata if it exists
      const quizData = doc.data();
      
      quizzes.push({
        id: quizId,
        questionCount,
        createdAt: quizData.createdAt?.toDate?.() || null,
        lastUsed: quizData.lastUsed?.toDate?.() || null,
        description: quizData.description || null,
        ...quizData
      });
    }
    
    // Sort by most recently used, then by creation date, then alphabetically
    quizzes.sort((a, b) => {
      if (a.lastUsed && b.lastUsed) {
        return new Date(b.lastUsed) - new Date(a.lastUsed);
      }
      if (a.lastUsed && !b.lastUsed) return -1;
      if (!a.lastUsed && b.lastUsed) return 1;
      if (a.createdAt && b.createdAt) {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      return a.id.localeCompare(b.id);
    });
    
    res.json({ ok: true, quizzes });
  } catch (e) {
    console.error('[import] Error fetching quizzes:', e);
    res.status(500).json({ ok: false, error: e.message });
  }
});

// GET /api/quizzes/:quizId/questions
importRouter.get('/quizzes/:quizId/questions', async (req, res) => {
  try {
    const { quizId } = req.params;
    const questionsRef = db().collection('quizzes').doc(quizId).collection('questions');
    const snapshot = await questionsRef.get();
    
    const questions = [];
    snapshot.forEach(doc => {
      questions.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    // Update lastUsed timestamp when questions are fetched (indicates quiz usage)
    if (questions.length > 0) {
      const quizRef = db().collection('quizzes').doc(quizId);
      await quizRef.set({ lastUsed: new Date() }, { merge: true });
    }
    
    res.json({ ok: true, questions });
  } catch (e) {
    console.error('[import] Error fetching questions:', e);
    res.status(500).json({ ok: false, error: e.message });
  }
});

// POST /api/quizzes/:quizId/import
importRouter.post('/quizzes/:quizId/import', upload.single('file'), async (req, res) => {
  console.log('[import] Import endpoint hit for quizId:', req.params.quizId);
  try {
    const { quizId } = req.params;
    if (!req.file) return res.status(400).json({ ok: false, error: 'NO_FILE' });
    let created = 0, skipped = 0;

    // Detect Family-Feud style plain text uploads (blocks separated by blank lines)
    const isText = req.file.mimetype?.includes('text') || /\.txt$/i.test(req.file.originalname || '');
    if (isText) {
      const raw = req.file.buffer.toString('utf8');
      // Split by blank lines to get question blocks
      const blocks = raw
        .split(/\r?\n\s*\r?\n/) // double newline
        .map(b => b.trim())
        .filter(Boolean);

      for (const block of blocks) {
        const lines = block.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        if (lines.length === 0) { skipped++; continue; }
        const text = lines[0];
        const answers = [];
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i];
          // Expect format: Answer Text - 50
          const m = line.match(/^(.*?)[\s\-–—:]+(\d{1,4})\s*$/);
          if (m) {
            const aText = m[1].trim().replace(/^"|"$/g, '');
            const pts = parseInt(m[2], 10) || 0;
            if (aText) answers.push({ text: aText, points: pts });
          }
        }
        if (!text) { skipped++; continue; }
        const ref = db().collection('quizzes').doc(quizId).collection('questions').doc();
        const maxPoints = answers.length ? Math.max(...answers.map(a => a.points || 0)) : 10;
        const questionData = {
          text,
          // keep points for compatibility (max of answers)
          points: maxPoints,
          roundId: 'default',
          questionId: ref.id,
          answers, // array of {text, points}
          createdAt: new Date().toISOString()
        };
        await ref.set(questionData, { merge: true });
        created++;
      }
    } else {
      // Fallback to existing CSV/XLSX workflow
      const wb = xlsx.read(req.file.buffer, { type: 'buffer' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = xlsx.utils.sheet_to_json(sheet);
      for (const r of rows) {
        const text = String(r.Question || r.question || r.questionText || '').trim();
        const points = Number(r.Points || r.points || 10);
        const roundId = String(r.Round || r.round || r.roundId || 'default').trim();
        const questionId = String(r.QuestionId || r.questionId || r.id || '').trim();
        // Optional answers in wide-sheet format: A1,P1,A2,P2...
        const answers = [];
        for (let i = 1; i <= 8; i++) {
          const a = r[`A${i}`] || r[`Answer${i}`];
          const p = r[`P${i}`] || r[`Points${i}`];
          if (a && (p || p === 0)) answers.push({ text: String(a).trim(), points: Number(p) || 0 });
        }
        
        if (!text) { 
          skipped++; 
          continue; 
        }
        
        const docId = questionId || undefined;
        const ref = docId 
          ? db().collection('quizzes').doc(quizId).collection('questions').doc(docId)
          : db().collection('quizzes').doc(quizId).collection('questions').doc();
        
        const questionData = { 
          text, 
          points, 
          roundId,
          questionId: questionId || ref.id,
          createdAt: new Date().toISOString(),
          ...(answers.length ? { answers } : {})
        };
        
        await ref.set(questionData, { merge: true });
        created++;
      }
    }
    
    // Update quiz metadata after importing questions
    if (created > 0) {
      const quizRef = db().collection('quizzes').doc(quizId);
      const quizDoc = await quizRef.get();
      const now = new Date();
      
      const quizMetadata = {
        lastUsed: now,
        ...(quizDoc.exists ? {} : { createdAt: now })
      };
      
      await quizRef.set(quizMetadata, { merge: true });
    }
    
    res.json({ ok: true, created, skipped });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// POST /api/quizzes/:quizId/repair - Fix questions with missing text fields
importRouter.post('/quizzes/:quizId/repair', async (req, res) => {
  try {
    const { quizId } = req.params;
    const questionsRef = db().collection('quizzes').doc(quizId).collection('questions');
    const snapshot = await questionsRef.get();
    
    let repaired = 0;
    let batch = db().batch();
    let batchOperationCount = 0;
    const FIRESTORE_BATCH_LIMIT = 500;
    
    for (const doc of snapshot.docs) {
      const data = doc.data();
      
      if (!data.text && (data.questionText || data.Question || data.question)) {
        const text = data.questionText || data.Question || data.question;
        batch.update(doc.ref, { text });
        batchOperationCount++;
        repaired++;
        
        // Check if we've reached the Firestore batch limit
        if (batchOperationCount >= FIRESTORE_BATCH_LIMIT) {
          await batch.commit();
          batch = db().batch();
          batchOperationCount = 0;
        }
      }
    }
    
    // Commit any remaining operations in the final batch
    if (batchOperationCount > 0) {
      await batch.commit();
    }
    
    res.json({ ok: true, repaired });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});
