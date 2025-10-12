import React, { useState, useEffect } from 'react';
import './Wildcard.css';

const API_BASE = 'http://localhost:5000/api';

function App() {
  const [code, setCode] = useState('');
  const [userId, setUserId] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [hasParticipated, setHasParticipated] = useState(false);
  const [userStatus, setUserStatus] = useState(null);
  const [showAnimation, setShowAnimation] = useState(false);

  // Generate unique user ID on component mount and check if already participated
  useEffect(() => {
    const storedUserId = localStorage.getItem('wildcardUserId');
    let currentUserId;

    if (storedUserId) {
      currentUserId = storedUserId;
      setUserId(storedUserId);
    } else {
      currentUserId = 'user_' + Math.random().toString(36).substr(2, 9);
      setUserId(currentUserId);
      localStorage.setItem('wildcardUserId', currentUserId);
    }

    checkUserStatus(currentUserId);
  }, []);

  const checkUserStatus = async (userId) => {
    try {
      const response = await fetch(`${API_BASE}/user-status/${userId}`);
      const data = await response.json();
      
      if (data.hasParticipated) {
        setHasParticipated(true);
        setUserStatus(data);
      }
    } catch (error) {
      console.error('Error checking user status:', error);
    }
  };

  const handleSubmit = async (e) => {
  e.preventDefault();
  
  if (!code.trim()) {
    setMessage('Please enter a code');
    setShowResult(true);
    return;
  }

  if (hasParticipated) {
    setMessage('❌ You have already entered a code. Only one entry per user allowed!');
    setShowResult(true);
    return;
  }

  setIsLoading(true);
  setMessage('');
  setShowResult(false);
  setShowAnimation(true);

  try {
    // Show animation for 3 seconds
    setTimeout(async () => {
      try {
        const response = await fetch(`${API_BASE}/validate-code`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ code: code.toUpperCase(), userId }),
        });

        const data = await response.json();

        setShowAnimation(false);

        if (data.isValid) {
          if (data.isWinner) {
            setMessage(`🏁 ${data.message}`);
            setHasParticipated(true);
            setUserStatus({
              hasParticipated: true,
              isWinner: true,
              clueMessage: data.message,
              codeUsed: code.toUpperCase()
            });
          } else {
            // Unlucky user - all spots taken
            setMessage('❌ ' + data.message);
          }
        } else {
          setMessage('❌ ' + data.message);
          if (data.message.includes('already entered')) {
            setHasParticipated(true);
          }
        }

        setShowResult(true);
        
      } catch (error) {
        console.error('Error validating code:', error);
        setShowAnimation(false);
        setMessage('❌ Pit stop! Technical issue. Please try again.');
        setShowResult(true);
      } finally {
        setIsLoading(false);
      }
    }, 3000); // 3-second animation

  } catch (error) {
    console.error('Error in submission:', error);
    setShowAnimation(false);
    setIsLoading(false);
  }
};

  // If user has already participated, show  result permanently
  if (hasParticipated && userStatus) {
    return (
      <div className="App">
        <div className="f1-container">
          <div className="f1-header">
            <div className="racing-stripes">
              <div className="stripe red"></div>
              <div className="stripe white"></div>
              <div className="stripe black"></div>
            </div>
            <div className="header-content">
              <h1 className="f1-title">DIGIHUNT-6.0</h1>
              <div className="f1-subtitle">WIN CLUE THROUGH WILD CARD</div>
              <div className="flag-container">
                <div className="checkered-flag">🏁</div>
              </div>
            </div>
          </div>

          <div className="f1-track">
            <div className="pit-lane">
              <div className={`race-result ${userStatus.isWinner ? 'winner' : 'dnf'} permanent-result`}>
                <div className="result-flag">
                  {userStatus.isWinner ? '🏁' : '🚩'}
                </div>
                <h3>YOUR RACE RESULT</h3>
                <div className="result-message">
                  {userStatus.isWinner ? userStatus.clueMessage : 'Thank you for participating in the race!, All winning positions have been taken!'}
                </div>
                <div className="race-details">
                  <p>Code Used: <strong>{userStatus.codeUsed}</strong></p>
                  <p>Status: <strong>{userStatus.isWinner ? 'LUCKY 🏆' : 'PARTICIPANT'}</strong></p>
                </div>
              </div>
            </div>

            <div className="track-markings">
              <div className="start-line"></div>
              <div className="drs-zone"></div>
              <div className="finish-line"></div>
            </div>
          </div>

          <div className="f1-footer">
            <div className="team-logos">
              <div className="logo">🚀</div>
              <div className="logo">🏎️</div>
              <div className="logo">⚡</div>
            </div>
            <div className="footer-text">
              ACM RACING • ONE ENTRY PER DRIVER • WILDCARD ENTRY
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <div className="f1-container">
        <div className="f1-header">
          <div className="racing-stripes">
            <div className="stripe red"></div>
            <div className="stripe white"></div>
            <div className="stripe black"></div>
          </div>
          <div className="header-content">
            <h1 className="f1-title">DIGIHUNT-6.0</h1>
            <div className="f1-subtitle">WIN CLUE THROUGH WILD CARD</div>
            <div className="flag-container">
              <div className="checkered-flag">🏁</div>
            </div>
          </div>
        </div>

        <div className="f1-track">
          <div className="pit-lane">
            {/* Animation Screen */}
            {showAnimation && (
              <div className="animation-screen">
                <div className="starting-grid">
                  <div className="grid-text">STARTING GRID</div>
                </div>
                
                <div className="race-car-animation">
                  <div className="f1-car">🏎️</div>
                  <div className="speed-lines">
                    <div className="speed-line"></div>
                    <div className="speed-line"></div>
                    <div className="speed-line"></div>
                    <div className="speed-line"></div>
                    <div className="speed-line"></div>
                  </div>
                </div>
                
                <div className="lap-counter">
                  <div className="lap-text">VALIDATING CODE</div>
                  <div className="lap-dots">
                    <div className="lap-dot active"></div>
                    <div className="lap-dot active"></div>
                    <div className="lap-dot active"></div>
                  </div>
                </div>
                
                <div className="team-radio">
                  <div className="radio-text">"Wait a minute .. Verifying your code..."</div>
                </div>
              </div>
            )}

            {/* Main Input Form  */}
            {!showAnimation && (
              <div className="code-pitstop">
                <h2>ENTER PIT LANE</h2>
                <p>Submit your code for a chance to win!<br/><strong>One entry per driver only.</strong></p>
                
                <form onSubmit={handleSubmit} className="code-form">
                  <div className="input-group">
                    <input
                      type="text"
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="ENTER YOUR CODE"
                      maxLength="10"
                      disabled={isLoading}
                      className="f1-input"
                    />
                  </div>
                  
                  <button 
                    type="submit" 
                    className={`f1-button ${isLoading ? 'loading' : ''}`}
                    disabled={isLoading || !code.trim()}
                  >
                    {isLoading ? (
                      <>
                        <div className="loading-spinner"></div>
                        SCANNING CODE...
                      </>
                    ) : (
                      'START ENGINE'
                    )}
                  </button>
                </form>
              </div>
            )}

            {/* Result Display */}
            {showResult && !showAnimation && (
              <div className={`race-result ${message.includes('🏁') ? 'winner' : 'dnf'}`}>
                <div className="result-flag">
                  {message.includes('🏁') ? '🏁' : '🚩'}
                </div>
                <div className="result-message">
                  {message}
                </div>
                {!message.includes('already entered') && !message.includes('Congratulations') && !message.includes('winning positions') && (
                  <button onClick={() => setShowResult(false)} className="pit-button">
                    TRY ANOTHER CODE
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="track-markings">
            <div className="start-line"></div>
            <div className="drs-zone"></div>
            <div className="finish-line"></div>
          </div>
        </div>

        <div className="f1-footer">
          <div className="team-logos">
            <div className="logo">🚀</div>
              <div className="logo">🏎️</div>
              <div className="logo">⚡</div>
          </div>
          <div className="footer-text">
            ACM RACING • ONE ENTRY PER DRIVER • WILDCARD ENTRY
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;