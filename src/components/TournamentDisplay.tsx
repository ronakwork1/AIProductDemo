import React from 'react';
import { Match } from '../types';

interface TournamentDisplayProps {
  matches: Match[];
  onGenerateMatches: () => void;
  canGenerateMatches: boolean;
}

const TournamentDisplay: React.FC<TournamentDisplayProps> = ({ 
  matches, 
  onGenerateMatches, 
  canGenerateMatches 
}) => {
  // Filter out completed matches and group by match type for better organization
  const pendingMatches = matches.filter(match => !match.result);
  const completedMatches = matches.filter(match => match.result);
  
  const matchesByType = {
    mens_doubles: pendingMatches.filter(match => match.type === 'mens_doubles'),
    mixed_doubles: pendingMatches.filter(match => match.type === 'mixed_doubles')
  };

  const MatchCard: React.FC<{ match: Match }> = ({ match }) => (
    <div className="match-card-modern">
      <div className="match-header-modern">
        <div className="match-type-badge-modern">
          <span className="match-icon">
            {match.type === 'mens_doubles' ? "👥" : "🤝"}
          </span>
          {match.type === 'mens_doubles' ? "Men's Doubles" : "Mixed Doubles"}
        </div>
        <div className="match-status-indicator">
          <span className="status-dot pending"></span>
          <span className="status-text">Pending</span>
        </div>
      </div>
      <div className="match-teams-modern">
        <div className="team-modern team1">
          <div className="team-header-modern">
            <h4>{match.team1Name}</h4>
            <small>Team {match.team1Captain}</small>
          </div>
          <div className="team-players-modern">
            {match.team1Players.map(player => (
              <div key={player.id} className="player-chip">
                <span className="player-avatar-small">
                  {player.gender === 'male' ? '👨' : '👩'}
                </span>
                <span className="player-name-small">{player.name}</span>
              </div>
            ))}
          </div>
        </div>
        
        <div className="vs-modern">
          <div className="vs-circle-modern">VS</div>
        </div>
        
        <div className="team-modern team2">
          <div className="team-header-modern">
            <h4>{match.team2Name}</h4>
            <small>Team {match.team2Captain}</small>
          </div>
          <div className="team-players-modern">
            {match.team2Players.map(player => (
              <div key={player.id} className="player-chip">
                <span className="player-avatar-small">
                  {player.gender === 'male' ? '👨' : '👩'}
                </span>
                <span className="player-name-small">{player.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="match-footer-modern">
        <div className="match-action-hint">
          💡 Enter results in the <strong>Results & Rankings</strong> tab
        </div>
      </div>
    </div>
  );

  return (
    <div className="tournament-display">
      <div className="tournament-header">
        <h2>Tournament Schedule</h2>
        {canGenerateMatches && (
          <button 
            onClick={onGenerateMatches}
            className="generate-matches-btn"
          >
            Generate Random Matches
          </button>
        )}
      </div>

      {matches.length === 0 ? (
        <div className="no-matches">
          <p>No matches scheduled yet.</p>
          {canGenerateMatches ? (
            <p>Click "Generate Random Matches" to create the tournament schedule using your saved pairings.</p>
          ) : (
            <p>Add teams with players and set their teammate pairings to generate matches.</p>
          )}
        </div>
      ) : pendingMatches.length === 0 ? (
        <div className="all-matches-completed">
          <div className="completion-celebration">
            <div className="celebration-icon">🎉</div>
            <h3>All Matches Completed!</h3>
            <p>Congratulations! The tournament is finished.</p>
            <div className="completion-stats">
              <div className="stat-item">
                <span className="stat-number">{matches.length}</span>
                <span className="stat-label">Total Matches</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">{completedMatches.length}</span>
                <span className="stat-label">Completed</span>
              </div>
            </div>
            <p className="next-step">Check the <strong>Results & Rankings</strong> tab to see final standings!</p>
          </div>
        </div>
      ) : (
        <div className="matches-container">
          {/* Tournament Progress Banner */}
          <div className="tournament-progress-banner">
            <div className="progress-info">
              <h3>🏆 Tournament Progress</h3>
              <div className="progress-details">
                <span className="pending-matches">
                  <strong>{pendingMatches.length}</strong> matches remaining
                </span>
                <span className="completed-matches">
                  <strong>{completedMatches.length}</strong> completed
                </span>
              </div>
            </div>
            <div className="progress-visual">
              <div className="progress-circle">
                <svg width="80" height="80" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="35" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="6"/>
                  <circle 
                    cx="40" 
                    cy="40" 
                    r="35" 
                    fill="none" 
                    stroke="white" 
                    strokeWidth="6"
                    strokeDasharray={`${matches.length > 0 ? (completedMatches.length / matches.length) * 220 : 0} 220`}
                    strokeDashoffset="55"
                    transform="rotate(-90 40 40)"
                    className="progress-arc"
                  />
                </svg>
                <div className="progress-percentage">
                  {matches.length > 0 ? Math.round((completedMatches.length / matches.length) * 100) : 0}%
                </div>
              </div>
            </div>
          </div>

          {/* Men's Doubles Matches */}
          {matchesByType.mens_doubles.length > 0 && (
            <div className="match-type-section">
              <h3 className="section-title">👥 Men's Doubles Matches ({matchesByType.mens_doubles.length} remaining)</h3>
              <p className="section-description">Individual pairing matches using saved teammate pairings</p>
              <div className="matches-grid">
                {matchesByType.mens_doubles.map(match => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            </div>
          )}
          
          {/* Mixed Doubles Matches */}
          {matchesByType.mixed_doubles.length > 0 && (
            <div className="match-type-section">
              <h3 className="section-title">🤝 Mixed Doubles Matches ({matchesByType.mixed_doubles.length} remaining)</h3>
              <p className="section-description">Individual pairing matches using saved teammate pairings</p>
              <div className="matches-grid">
                {matchesByType.mixed_doubles.map(match => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            </div>
          )}
          
          {/* Tournament Overview - Visual Dashboard */}
          <div className="tournament-visual-dashboard">
            <h3>📊 Tournament Overview</h3>
            <p className="dashboard-description">Visual tournament progress and statistics</p>
            
            <div className="dashboard-container">
              {/* Pie Chart Section */}
              <div className="pie-chart-section">
                <div className="pie-chart-container">
                  <div className="pie-chart">
                    <svg width="200" height="200" viewBox="0 0 200 200" className="pie-svg">
                      {/* Background circle */}
                      <circle cx="100" cy="100" r="80" fill="none" stroke="#f0f0f0" strokeWidth="20"/>
                      
                      {/* Completed matches arc */}
                      {matches.length > 0 && (
                        <circle 
                          cx="100" 
                          cy="100" 
                          r="80" 
                          fill="none" 
                          stroke="#4CAF50" 
                          strokeWidth="20"
                          strokeDasharray={`${(completedMatches.length / matches.length) * 502.65} 502.65`}
                          strokeDashoffset="125.66"
                          transform="rotate(-90 100 100)"
                          className="progress-arc"
                        />
                      )}
                      
                      {/* Center text */}
                      <text x="100" y="95" textAnchor="middle" className="pie-center-number">
                        {matches.length > 0 ? Math.round((completedMatches.length / matches.length) * 100) : 0}%
                      </text>
                      <text x="100" y="115" textAnchor="middle" className="pie-center-label">
                        Complete
                      </text>
                    </svg>
                  </div>
                  <div className="pie-legend">
                    <div className="legend-item completed">
                      <div className="legend-color"></div>
                      <span>Completed ({completedMatches.length})</span>
                    </div>
                    <div className="legend-item pending">
                      <div className="legend-color"></div>
                      <span>Pending ({pendingMatches.length})</span>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Statistics Cards */}
              <div className="stats-cards-grid">
                <div className="visual-stat-card total-card">
                  <div className="stat-header">
                    <span className="stat-icon">🏆</span>
                    <h4>Total Matches</h4>
                  </div>
                  <div className="stat-number-large">{matches.length}</div>
                  <div className="stat-progress-ring">
                    <svg width="60" height="60" viewBox="0 0 60 60">
                      <circle cx="30" cy="30" r="25" fill="none" stroke="#e0e0e0" strokeWidth="4"/>
                      <circle 
                        cx="30" 
                        cy="30" 
                        r="25" 
                        fill="none" 
                        stroke="#2196F3" 
                        strokeWidth="4"
                        strokeDasharray={`${matches.length > 0 ? (completedMatches.length / matches.length) * 157 : 0} 157`}
                        strokeDashoffset="39.25"
                        transform="rotate(-90 30 30)"
                      />
                    </svg>
                    <span className="ring-percentage">
                      {matches.length > 0 ? Math.round((completedMatches.length / matches.length) * 100) : 0}%
                    </span>
                  </div>
                </div>
                
                <div className="visual-stat-card mens-card">
                  <div className="stat-header">
                    <span className="stat-icon">👥</span>
                    <h4>Men's Doubles</h4>
                  </div>
                  <div className="stat-number-large">{matchesByType.mens_doubles.length}</div>
                  <div className="stat-details">
                    <span className="completed-count">
                      {matches.filter(m => m.type === 'mens_doubles' && m.result).length} completed
                    </span>
                    <div className="progress-bar-mini">
                      <div 
                        className="progress-fill-mini mens"
                        style={{ 
                          width: `${matches.filter(m => m.type === 'mens_doubles').length > 0 
                            ? (matches.filter(m => m.type === 'mens_doubles' && m.result).length / matches.filter(m => m.type === 'mens_doubles').length) * 100 
                            : 0}%` 
                        }}
                      ></div>
                    </div>
                  </div>
                </div>
                
                <div className="visual-stat-card mixed-card">
                  <div className="stat-header">
                    <span className="stat-icon">🤝</span>
                    <h4>Mixed Doubles</h4>
                  </div>
                  <div className="stat-number-large">{matchesByType.mixed_doubles.length}</div>
                  <div className="stat-details">
                    <span className="completed-count">
                      {matches.filter(m => m.type === 'mixed_doubles' && m.result).length} completed
                    </span>
                    <div className="progress-bar-mini">
                      <div 
                        className="progress-fill-mini mixed"
                        style={{ 
                          width: `${matches.filter(m => m.type === 'mixed_doubles').length > 0 
                            ? (matches.filter(m => m.type === 'mixed_doubles' && m.result).length / matches.filter(m => m.type === 'mixed_doubles').length) * 100 
                            : 0}%` 
                        }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Tournament Status Banner */}
            {matches.length > 0 && (
              <div className="tournament-status-banner">
                {completedMatches.length === matches.length ? (
                  <div className="status-complete">
                    <span className="status-icon">🎉</span>
                    <span className="status-text">Tournament Complete!</span>
                    <span className="status-subtext">Check Results & Rankings for final standings</span>
                  </div>
                ) : (
                  <div className="status-in-progress">
                    <span className="status-icon">⚡</span>
                    <span className="status-text">Tournament In Progress</span>
                    <span className="status-subtext">{pendingMatches.length} matches remaining</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}


    </div>
  );
};

export default TournamentDisplay;

