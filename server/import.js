import express from 'express';
import multer from 'multer';
import xlsx from 'xlsx';
import { db } from './firestore.js';

const upload = multer({ storage: multer.memoryStorage() });
export const importRouter = express.Router();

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
    const wb = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = xlsx.utils.sheet_to_json(sheet);
    let created = 0, skipped = 0;
    for (const r of rows) {
      const text = String(r.Question || r.question || r.questionText || '').trim();
      const points = Number(r.Points || r.points || 10);
      const roundId = String(r.Round || r.round || r.roundId || 'default').trim();
      const questionId = String(r.QuestionId || r.questionId || r.id || '').trim();
      
      if (!text) { 
        skipped++; 
        continue; 
      }
      
      // Use questionId as document ID if provided, otherwise auto-generate
      const docId = questionId || undefined;
      const ref = docId 
        ? db().collection('quizzes').doc(quizId).collection('questions').doc(docId)
        : db().collection('quizzes').doc(quizId).collection('questions').doc();
      
      const questionData = { 
        text, 
        points, 
        roundId,
        questionId: questionId || ref.id,
        createdAt: new Date().toISOString()
      };
      
      await ref.set(questionData, { merge: true });
      created++;    }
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
