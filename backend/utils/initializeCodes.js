const Code = require('../models/Code');

const initializeCodes = async () => {
  try {
    const codes = [
      'WILD123', 'CARD456', 'UNI789', 'COLLEGE0',
      'WINNER1', 'LUCKY23', 'CODE45', 'MYST67',
      'SECRET8', 'FINAL99'
    ];

    for (const code of codes) {
      await Code.findOneAndUpdate(
        { code },
        { code, isValid: true },
        { upsert: true, new: true }
      );
    }
    console.log('Valid codes initialized successfully');
  } catch (error) {
    console.error('Error initializing codes:', error);
  }
};

module.exports = initializeCodes;