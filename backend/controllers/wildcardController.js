const Code = require('../models/Code');
const UserEntry = require('../models/UserEntry');

// Validate code and assign clues
const validateCode = async (req, res) => {
  try {
    const { code, userId } = req.body;

    if (!code || !userId) {
      return res.status(400).json({ error: 'Code and userId are required' });
    }

    // Check if user has already entered ANY code
    const existingUserEntry = await UserEntry.findOne({ userId });
    if (existingUserEntry) {
      return res.json({
        isValid: false,
        isWinner: existingUserEntry.isWinner,
        message: existingUserEntry.isWinner ? 
          `You've already participated! ${existingUserEntry.clueMessage}` : 
          'You have already entered a code. Only one entry per user allowed!'
      });
    }

    // Check if code is valid
    const validCode = await Code.findOne({ code: code.toUpperCase(), isValid: true });
    if (!validCode) {
      return res.json({ 
        isValid: false, 
        message: 'Invalid code! Please check your code and try again.' 
      });
    }

    // Get total winners count
    const winnerCount = await UserEntry.countDocuments({ isWinner: true });
    
    let response = {
      isValid: true,
      isWinner: false,
      clueType: null,
      clueMessage: '',
      message: 'Sorry! All winning positions have been taken!'
    };

    // Checking user (first 8 unique users)
    if (winnerCount < 8) {
      response.isWinner = true;
      
      // Assign clues based on winner count
      if (winnerCount < 3) {
        response.clueType = 'clue1';
        response.clueMessage = 'Congratulations! You won Clue 1: "Clue1"';
      } else if (winnerCount < 6) {
        response.clueType = 'clue2';
        response.clueMessage = 'Congratulations! You won Clue 2: "Clue2"';
      } else {
        response.clueType = 'clue3';
        response.clueMessage = 'Congratulations! You won Clue 3: "Clue3"';
      }
      
      response.message = response.clueMessage;

      // ✅ ONLY SAVE TO DATABASE IF USER IS A WINNER (first 8 users)
      const userEntry = new UserEntry({
        code: code.toUpperCase(),
        userId,
        isWinner: response.isWinner,
        clueType: response.clueType,
        clueMessage: response.clueMessage
      });

      await userEntry.save();
    } else {
      // ❌ DON'T save unlucky users to database
      response.message = 'Sorry! All winning positions have been taken. Better luck next time!';
    }

    res.json(response);
  } catch (error) {
    console.error('Error validating code:', error);
    
    // Handle duplicate key error (user trying to enter multiple codes)
    if (error.code === 11000) {
      return res.json({
        isValid: false,
        message: 'You have already entered a code. Only one entry per user allowed!'
      });
    }
    
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get user participation status
const getUserStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    
    const userEntry = await UserEntry.findOne({ userId });
    
    if (!userEntry) {
      return res.json({ hasParticipated: false });
    }
    
    res.json({
      hasParticipated: true,
      isWinner: userEntry.isWinner,
      clueMessage: userEntry.clueMessage,
      codeUsed: userEntry.code,
      timestamp: userEntry.timestamp
    });
  } catch (error) {
    console.error('Error getting user status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};


// Health check
const healthCheck = (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
};

module.exports = {
  validateCode,
  getUserStatus,
  healthCheck
};