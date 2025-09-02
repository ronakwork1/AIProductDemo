import React, { useState } from 'react';
import { Match, MatchResult, TeamScore } from '../types';

interface ResultsManagementProps {
  matches: Match[];
  onMatchUpdate: (updatedMatches: Match[]) => void;
}

const ResultsManagement: React.FC<ResultsManagementProps> = ({ matches, onMatchUpdate }) => {
  const [selectedMatch, setSelectedMatch] = useState<string>('');
  const [team1Score, setTeam1Score] = useState<string>('');
  const [team2Score, setTeam2Score] = useState<string>('');
  const [teamSearchFilter, setTeamSearchFilter] = useState<string>('');
  const [showSuggestions, setShowSuggestions] = useState<boolean>(false);
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [editTeam1Score, setEditTeam1Score] = useState<string>('');
  const [editTeam2Score, setEditTeam2Score] = useState<string>('');

  const calculateTeamScores = (): TeamScore[] => {
    const teamScores = new Map<string, TeamScore>();
    
    // Initialize all teams based on captain names
    matches.forEach(match => {
      if (!teamScores.has(match.team1Captain)) {
        teamScores.set(match.team1Captain, {
          teamId: match.team1Captain,
          teamName: match.team1Captain,
          totalPoints: 0,
          wins: 0,
          losses: 0
        });
      }
      if (!teamScores.has(match.team2Captain)) {
        teamScores.set(match.team2Captain, {
          teamId: match.team2Captain,
          teamName: match.team2Captain,
          totalPoints: 0,
          wins: 0,
          losses: 0
        });
      }
    });

    // Calculate scores from completed matches - aggregate by team captain
    matches.forEach(match => {
      if (match.result) {
        const team1Stats = teamScores.get(match.team1Captain)!;
        const team2Stats = teamScores.get(match.team2Captain)!;
        
        if (match.result.winner === 'team1') {
          team1Stats.totalPoints += 2;
          team1Stats.wins += 1;
          team2Stats.losses += 1;
        } else {
          team2Stats.totalPoints += 2;
          team2Stats.wins += 1;
          team1Stats.losses += 1;
        }
      }
    });

    return Array.from(teamScores.values()).sort((a, b) => b.totalPoints - a.totalPoints);
  };



  const getTeamSuggestions = (): string[] => {
    if (!teamSearchFilter) return [];
    return uniqueTeams.filter(team => 
      team.toLowerCase().startsWith(teamSearchFilter.toLowerCase())
    ).slice(0, 5); // Limit to 5 suggestions
  };

  const handleTeamFilterChange = (value: string) => {
    setTeamSearchFilter(value);
    setShowSuggestions(value.length > 0);
  };

  const selectTeamSuggestion = (teamName: string) => {
    setTeamSearchFilter(teamName);
    setShowSuggestions(false);
  };

  const submitResult = () => {
    const score1 = parseInt(team1Score) || 0;
    const score2 = parseInt(team2Score) || 0;

    if (!selectedMatch) {
      alert('Please select a match');
      return;
    }

    if (team1Score === '' || team2Score === '') {
      alert('Please enter scores for both teams');
      return;
    }

    if (score1 === score2) {
      alert('Scores must be different - no ties allowed');
      return;
    }

    if (score1 < 0 || score2 < 0) {
      alert('Scores must be positive numbers');
      return;
    }

    const matchIndex = matches.findIndex(m => m.id === selectedMatch);
    if (matchIndex === -1) return;

    const winner = score1 > score2 ? 'team1' : 'team2';
    const result: MatchResult = {
      team1Score: score1,
      team2Score: score2,
      winner
    };

    const updatedMatches = [...matches];
    updatedMatches[matchIndex] = {
      ...updatedMatches[matchIndex],
      result
    };

    onMatchUpdate(updatedMatches);
    setSelectedMatch('');
    setTeam1Score('');
    setTeam2Score('');
  };

  const startEditingMatch = (matchId: string) => {
    const match = matches.find(m => m.id === matchId);
    if (match && match.result) {
      setEditingMatchId(matchId);
      setEditTeam1Score(match.result.team1Score.toString());
      setEditTeam2Score(match.result.team2Score.toString());
    }
  };

  const cancelEditing = () => {
    setEditingMatchId(null);
    setEditTeam1Score('');
    setEditTeam2Score('');
  };

  const confirmEditMatch = () => {
    if (!editingMatchId) return;

    const score1 = parseInt(editTeam1Score) || 0;
    const score2 = parseInt(editTeam2Score) || 0;

    if (editTeam1Score === '' || editTeam2Score === '') {
      alert('Please enter scores for both teams');
      return;
    }

    if (score1 === score2) {
      alert('Scores must be different - no ties allowed');
      return;
    }

    if (score1 < 0 || score2 < 0) {
      alert('Scores must be positive numbers');
      return;
    }

    const matchIndex = matches.findIndex(m => m.id === editingMatchId);
    if (matchIndex === -1) return;

    const winner = score1 > score2 ? 'team1' : 'team2';
    const result: MatchResult = {
      team1Score: score1,
      team2Score: score2,
      winner
    };

    const updatedMatches = [...matches];
    updatedMatches[matchIndex] = {
      ...updatedMatches[matchIndex],
      result
    };

    onMatchUpdate(updatedMatches);
    setEditingMatchId(null);
    setEditTeam1Score('');
    setEditTeam2Score('');
  };

  const uncompletedMatches = matches.filter(match => !match.result);
  const completedMatches = matches.filter(match => match.result);
  const teamScores = calculateTeamScores();
  
  // Get unique team names for search suggestions
  const uniqueTeams = Array.from(new Set([
    ...matches.map(m => m.team1Captain),
    ...matches.map(m => m.team2Captain)
  ])).sort();

  return (
    <div className="results-management">
      <h2>Tournament Results</h2>

      {/* Team Rankings */}
      <div className="team-rankings">
        <h3>🏆 Team Rankings</h3>
        <p className="rankings-description">Aggregated scores from all pairing matches per team</p>
        <div className="rankings-table">
          <div className="ranking-header">
            <span>Rank</span>
            <span>Team Captain</span>
            <span>Points</span>
            <span>Wins</span>
            <span>Losses</span>
          </div>
          {teamScores.map((team, index) => (
            <div key={team.teamId} className={`ranking-row ${index === 0 ? 'winner' : ''}`}>
              <span className="rank">#{index + 1}</span>
              <span className="team-name">{team.teamName}</span>
              <span className="points">{team.totalPoints}</span>
              <span className="wins">{team.wins}</span>
              <span className="losses">{team.losses}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Team Search - Enhanced Visual Design */}
      <div className="filter-dashboard">
        <h3>🔍 Filter by Team</h3>
        <p className="dashboard-description">Search and filter matches by team captain</p>
        
        <div className="filter-container">
          {/* Enhanced Search Input Section with Autocomplete */}
          <div className="search-section">
            <div className="search-input-container-modern">
              <div className="search-icon">🔍</div>
              <input
                type="text"
                placeholder="Type team captain name (e.g., 'B' for Bowser)..."
                value={teamSearchFilter}
                onChange={(e) => handleTeamFilterChange(e.target.value)}
                onFocus={() => setShowSuggestions(teamSearchFilter.length > 0)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                className="enhanced-search-input"
              />
              {teamSearchFilter && (
                <button 
                  onClick={() => {
                    setTeamSearchFilter('');
                    setShowSuggestions(false);
                  }}
                  className="clear-search-icon"
                  title="Clear search"
                >
                  ✕
                </button>
              )}
              
              {/* Autocomplete Suggestions */}
              {showSuggestions && getTeamSuggestions().length > 0 && (
                <div className="autocomplete-suggestions">
                  {getTeamSuggestions().map(teamName => {
                    const matchingPart = teamName.substring(0, teamSearchFilter.length);
                    const remainingPart = teamName.substring(teamSearchFilter.length);
                    
                    return (
                      <div 
                        key={teamName}
                        className="suggestion-item"
                        onClick={() => selectTeamSuggestion(teamName)}
                      >
                        <div className="suggestion-content">
                          <span className="team-icon">👑</span>
                          <span className="suggestion-text">
                            <span className="matching-text">{matchingPart}</span>
                            <span className="remaining-text">{remainingPart}</span>
                          </span>
                          <span className="team-match-count">
                            {matches.filter(m => m.team1Captain === teamName || m.team2Captain === teamName).length} matches
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          
          {/* Quick Team Selection */}
          <div className="quick-select-section">
            <h4 className="section-title">Quick Select Teams</h4>
            <div className="team-buttons-grid">
              {uniqueTeams.map(teamName => {
                const teamMatches = matches.filter(m => m.team1Captain === teamName || m.team2Captain === teamName);
                const completedCount = teamMatches.filter(m => m.result).length;
                const totalCount = teamMatches.length;
                
                return (
                  <button
                    key={teamName}
                    onClick={() => setTeamSearchFilter(teamName)}
                    className={`enhanced-team-btn ${teamSearchFilter === teamName ? 'active' : ''}`}
                  >
                    <div className="team-btn-header">
                      <span className="team-name">{teamName}</span>
                      <span className="team-badge">{totalCount}</span>
                    </div>
                    <div className="team-btn-progress">
                      <div className="team-progress-bar">
                        <div 
                          className="team-progress-fill"
                          style={{ width: `${totalCount > 0 ? (completedCount / totalCount) * 100 : 0}%` }}
                        ></div>
                      </div>
                      <span className="team-progress-text">{completedCount}/{totalCount} done</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          
          {/* Active Filter Display */}
          {teamSearchFilter && (
            <div className="active-filter-display">
              <div className="filter-status">
                <span className="filter-icon">📊</span>
                <span className="filter-text">Showing matches for: <strong>{teamSearchFilter}</strong></span>
                <span className="filter-count">
                  {matches.filter(match => 
                    match.team1Captain.toLowerCase().includes(teamSearchFilter.toLowerCase()) ||
                    match.team2Captain.toLowerCase().includes(teamSearchFilter.toLowerCase())
                  ).length} matches found
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Enter Results - Enhanced Visual Design */}
      {uncompletedMatches.length > 0 && (
        <div className="results-dashboard">
          <h3>📝 Enter Match Results</h3>
          <p className="dashboard-description">
            {selectedMatch
              ? "Enter the scores for the selected match below"
              : "Select a match above and enter scores to update team standings"
            }
          </p>
          
          <div className="results-container">
            {/* Match Selection Card */}
            <div className="match-selection-card">
              <h4 className="card-title">
                <span className="card-icon">🎯</span>
                Select Match
              </h4>
              <select
                value={selectedMatch}
                onChange={(e) => setSelectedMatch(e.target.value)}
                className="enhanced-match-select"
              >
                <option value="">Choose a match to enter results...</option>
                {uncompletedMatches
                  .filter(match =>
                    !teamSearchFilter ||
                    match.team1Captain.toLowerCase().includes(teamSearchFilter.toLowerCase()) ||
                    match.team2Captain.toLowerCase().includes(teamSearchFilter.toLowerCase())
                  )
                  .map(match => {
                    const team1Players = match.team1Players.map(p => p.name).join(', ');
                    const team2Players = match.team2Players.map(p => p.name).join(', ');
                    return (
                      <option key={match.id} value={match.id}>
                        {match.type === 'mens_doubles' ? "👥 Men's Doubles" : "🤝 Mixed Doubles"}: [{team1Players}] vs [{team2Players}] ({match.team1Name} vs {match.team2Name})
                      </option>
                    );
                  })}
              </select>
              
              {selectedMatch && (
                <div className="selected-match-info">
                  <div className="match-teams">
                    <span className="team-label">Players:</span>
                    <div className="players-vs-display">
                      <div className="team-players-list">
                        {matches.find(m => m.id === selectedMatch)?.team1Players.map(player => (
                          <span key={player.id} className="player-highlight">
                            {player.gender === 'male' ? '👨' : '👩'} {player.name}
                          </span>
                        ))}
                      </div>
                      <span className="vs-text">vs</span>
                      <div className="team-players-list">
                        {matches.find(m => m.id === selectedMatch)?.team2Players.map(player => (
                          <span key={player.id} className="player-highlight">
                            {player.gender === 'male' ? '👨' : '👩'} {player.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="match-team-names">
                    <span className="team-label">Teams:</span>
                    <span className="team-vs">
                      {matches.find(m => m.id === selectedMatch)?.team1Captain}
                      <span className="vs-text">vs</span>
                      {matches.find(m => m.id === selectedMatch)?.team2Captain}
                    </span>
                  </div>
                </div>
              )}
            </div>
            
            {/* Score Entry Card */}
            {selectedMatch && (
              <div className="score-entry-card">
                <div className="score-entry-header">
                  <button
                    onClick={() => setSelectedMatch('')}
                    className="back-to-selection-btn"
                    title="Select a different match"
                  >
                    <span className="back-icon">⬅️</span>
                    <span className="back-text">Change Match</span>
                  </button>
                  <h4 className="card-title">
                    <span className="card-icon">📊</span>
                    Enter Scores
                  </h4>
                </div>

                {/* Match Summary Display */}
                <div className="match-summary-initial">
                  <div className="summary-team team1-initial">
                    <div className="team-name-display">{matches.find(m => m.id === selectedMatch)?.team1Name}</div>
                    <div className="team-captain-display">Captain: {matches.find(m => m.id === selectedMatch)?.team1Captain}</div>
                    <div className="players-grid-initial">
                      {matches.find(m => m.id === selectedMatch)?.team1Players.map(player => (
                        <div key={player.id} className="player-chip-initial">
                          <span className="player-icon-initial">{player.gender === 'male' ? '👨' : '👩'}</span>
                          <span className="player-name-initial">{player.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="vs-center-initial">
                    <div className="vs-circle-initial">
                      <span className="vs-label">VS</span>
                      <div className="match-type-badge-initial">
                        {matches.find(m => m.id === selectedMatch)?.type === 'mens_doubles' ? "👥 Men's" : "🤝 Mixed"}
                      </div>
                    </div>
                  </div>

                  <div className="summary-team team2-initial">
                    <div className="team-name-display">{matches.find(m => m.id === selectedMatch)?.team2Name}</div>
                    <div className="team-captain-display">Captain: {matches.find(m => m.id === selectedMatch)?.team2Captain}</div>
                    <div className="players-grid-initial">
                      {matches.find(m => m.id === selectedMatch)?.team2Players.map(player => (
                        <div key={player.id} className="player-chip-initial">
                          <span className="player-icon-initial">{player.gender === 'male' ? '👨' : '👩'}</span>
                          <span className="player-name-initial">{player.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Score Input Section */}
                <div className="score-input-section">
                  <div className="score-input-container-aligned">
                    <div className="score-input-group">
                      <label className="score-input-label-aligned">{matches.find(m => m.id === selectedMatch)?.team1Name} Score</label>
                      <div className="input-wrapper-aligned">
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={team1Score}
                          onChange={(e) => {
                            const value = e.target.value.replace(/[^0-9]/g, '');
                            setTeam1Score(value);
                          }}
                          onKeyPress={(e) => {
                            if (!/[0-9]/.test(e.key) && e.key !== 'Backspace' && e.key !== 'Delete') {
                              e.preventDefault();
                            }
                          }}
                          className="enhanced-score-input-aligned"
                          placeholder="0"
                          maxLength={2}
                        />
                        <div className="input-highlight-effect"></div>
                      </div>
                    </div>

                    <div className="score-comparison-center">
                      <div className="comparison-display">
                        {team1Score && team2Score && (
                          <div className={`comparison-result ${parseInt(team1Score) > parseInt(team2Score) ? 'team1-leading' : parseInt(team1Score) < parseInt(team2Score) ? 'team2-leading' : 'tied'}`}>
                            {parseInt(team1Score) > parseInt(team2Score) ? (
                              <><span className="leading-arrow">👈</span> {matches.find(m => m.id === selectedMatch)?.team1Name} Leading</>
                            ) : parseInt(team1Score) < parseInt(team2Score) ? (
                              <>{matches.find(m => m.id === selectedMatch)?.team2Name} Leading <span className="leading-arrow">👉</span></>
                            ) : (
                              <>⚖️ Scores Tied</>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="score-input-group">
                      <label className="score-input-label-aligned">{matches.find(m => m.id === selectedMatch)?.team2Name} Score</label>
                      <div className="input-wrapper-aligned">
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={team2Score}
                          onChange={(e) => {
                            const value = e.target.value.replace(/[^0-9]/g, '');
                            setTeam2Score(value);
                          }}
                          onKeyPress={(e) => {
                            if (!/[0-9]/.test(e.key) && e.key !== 'Backspace' && e.key !== 'Delete') {
                              e.preventDefault();
                            }
                          }}
                          className="enhanced-score-input-aligned"
                          placeholder="0"
                          maxLength={2}
                        />
                        <div className="input-highlight-effect"></div>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="submit-section-modern">
                  <div className="score-validation">
                    {team1Score && team2Score && parseInt(team1Score) === parseInt(team2Score) && (
                      <div className="validation-message error">
                        ⚠️ Scores must be different - no ties allowed
                      </div>
                    )}
                    {team1Score && team2Score && parseInt(team1Score) !== parseInt(team2Score) && (
                      <div className="validation-message success">
                        ✅ Ready to submit - {parseInt(team1Score) > parseInt(team2Score) ? 
                          matches.find(m => m.id === selectedMatch)?.team1Name : 
                          matches.find(m => m.id === selectedMatch)?.team2Name} wins!
                      </div>
                    )}
                    {(!team1Score || !team2Score) && (selectedMatch) && (
                      <div className="validation-message info">
                        💡 Enter scores for both teams to submit results
                      </div>
                    )}
                  </div>
                  
                  <button 
                    onClick={submitResult} 
                    className="enhanced-submit-btn-modern"
                    disabled={!team1Score || !team2Score || parseInt(team1Score) === parseInt(team2Score)}
                  >
                    <span className="btn-icon">🏆</span>
                    Submit Match Result
                  </button>
                  
                  {/* Quick Score Buttons */}
                  <div className="quick-score-section">
                    <p className="quick-score-label">Quick Common Scores:</p>
                    <div className="quick-score-buttons">
                      <button 
                        onClick={() => {setTeam1Score('11'); setTeam2Score('9');}}
                        className="quick-score-btn"
                      >
                        11-9
                      </button>
                      <button 
                        onClick={() => {setTeam1Score('11'); setTeam2Score('7');}}
                        className="quick-score-btn"
                      >
                        11-7
                      </button>
                      <button 
                        onClick={() => {setTeam1Score('11'); setTeam2Score('5');}}
                        className="quick-score-btn"
                      >
                        11-5
                      </button>
                      <button 
                        onClick={() => {setTeam1Score(''); setTeam2Score('');}}
                        className="quick-score-btn clear"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Completed Matches */}
      {completedMatches.length > 0 && (
        <div className="completed-matches">
          <h3>✅ Completed Matches ({completedMatches.filter(match =>
            !teamSearchFilter ||
            match.team1Captain.toLowerCase().includes(teamSearchFilter.toLowerCase()) ||
            match.team2Captain.toLowerCase().includes(teamSearchFilter.toLowerCase())
          ).length}/{completedMatches.length})</h3>
          <div className="completed-matches-grid">
            {completedMatches
              .filter(match =>
                !teamSearchFilter ||
                match.team1Captain.toLowerCase().includes(teamSearchFilter.toLowerCase()) ||
                match.team2Captain.toLowerCase().includes(teamSearchFilter.toLowerCase())
              )
              .map(match => (
              <div key={match.id} className="completed-match-card">
                <div className="match-header-completed">
                  <div className="match-type-badge">
                    {match.type === 'mens_doubles' ? "👥 Men's Doubles" : "🤝 Mixed Doubles"}
                  </div>
                  <button
                    onClick={() => startEditingMatch(match.id)}
                    className="edit-match-btn"
                    title="Edit match result"
                  >
                    <span className="edit-icon">✏️</span>
                    <span>Edit Score</span>
                  </button>
                </div>

                {editingMatchId === match.id ? (
                  <div className="edit-match-interface">
                    <div className="edit-header">
                      <h4>🎯 Edit Match Result</h4>
                      <div className="match-type-indicator">
                        {match.type === 'mens_doubles' ? "👥 Men's Doubles" : "🤝 Mixed Doubles"}
                      </div>
                    </div>

                    {/* Match Summary Display */}
                    <div className="match-summary-display">
                      <div className="summary-team team1-summary">
                        <div className="team-name-large">{match.team1Name}</div>
                        <div className="team-captain">Captain: {match.team1Captain}</div>
                        <div className="players-display">
                          {match.team1Players.map(player => (
                            <div key={player.id} className="player-card-enhanced">
                              <span className="player-gender-icon">{player.gender === 'male' ? '👨' : '👩'}</span>
                              <span className="player-name-enhanced">{player.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="summary-vs">
                        <div className="vs-circle-large">
                          <span>VS</span>
                          <div className="current-score-display">
                            {editTeam1Score || '0'} - {editTeam2Score || '0'}
                          </div>
                        </div>
                      </div>

                      <div className="summary-team team2-summary">
                        <div className="team-name-large">{match.team2Name}</div>
                        <div className="team-captain">Captain: {match.team2Captain}</div>
                        <div className="players-display">
                          {match.team2Players.map(player => (
                            <div key={player.id} className="player-card-enhanced">
                              <span className="player-gender-icon">{player.gender === 'male' ? '👨' : '👩'}</span>
                              <span className="player-name-enhanced">{player.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="edit-score-inputs">
                      <div className="edit-team-score">
                        <div className="input-section">
                          <label className="score-input-label">{match.team1Name} Score</label>
                          <div className="score-input-container">
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              value={editTeam1Score}
                              onChange={(e) => setEditTeam1Score(e.target.value.replace(/[^0-9]/g, ''))}
                              className="edit-score-input"
                              placeholder="0"
                              maxLength={2}
                            />
                            <div className="input-glow"></div>
                          </div>
                        </div>
                      </div>

                      <div className="vs-edit">
                        <div className="vs-sparkle">⚡</div>
                        <span>SCORE</span>
                        <div className="vs-sparkle">⚡</div>
                      </div>

                      <div className="edit-team-score">
                        <div className="input-section">
                          <label className="score-input-label">{match.team2Name} Score</label>
                          <div className="score-input-container">
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              value={editTeam2Score}
                              onChange={(e) => setEditTeam2Score(e.target.value.replace(/[^0-9]/g, ''))}
                              className="edit-score-input"
                              placeholder="0"
                              maxLength={2}
                            />
                            <div className="input-glow"></div>
                          </div>
                        </div>
                      </div>
                    </div>
                    {/* Cancel Button - Prominent Position */}
                    <div className="cancel-section">
                      <div className="cancel-note">
                        <span className="note-icon">💡</span>
                        <span className="note-text">Original scores will be kept if you cancel</span>
                      </div>
                      <button
                        onClick={cancelEditing}
                        className="cancel-edit-main-btn"
                        title="Cancel editing and keep original scores"
                      >
                        <span className="cancel-icon">❌</span>
                        <span className="cancel-text">Keep Original Scores</span>
                      </button>
                    </div>

                    <div className="edit-actions">
                      <button
                        onClick={confirmEditMatch}
                        className="confirm-edit-btn"
                        disabled={!editTeam1Score || !editTeam2Score || parseInt(editTeam1Score) === parseInt(editTeam2Score)}
                      >
                        <span className="btn-icon">🎉</span>
                        Save New Scores
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="team-info">
                      <small>Teams: {match.team1Captain} vs {match.team2Captain}</small>
                    </div>
                    <div className="match-result">
                      <div className={`team-result ${match.result?.winner === 'team1' ? 'winner' : 'loser'}`}>
                        <h4>{match.team1Name}</h4>
                        <span className="score">{match.result?.team1Score}</span>
                      </div>
                      <div className="vs-result">VS</div>
                      <div className={`team-result ${match.result?.winner === 'team2' ? 'winner' : 'loser'}`}>
                        <h4>{match.team2Name}</h4>
                        <span className="score">{match.result?.team2Score}</span>
                      </div>
                    </div>
                    <div className="players-in-match">
                      <div className="team-players">
                        {match.team1Players.map(player => (
                          <span key={player.id} className="player-name">
                            {player.name}
                          </span>
                        ))}
                      </div>
                      <div className="team-players">
                        {match.team2Players.map(player => (
                          <span key={player.id} className="player-name">
                            {player.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tournament Progress */}
      <div className="tournament-progress">
        <h3>📈 Tournament Progress</h3>
        <div className="progress-bar">
          <div 
            className="progress-fill"
            style={{ width: `${(completedMatches.length / matches.length) * 100}%` }}
          ></div>
        </div>
        <div className="progress-stats">
          <p><strong>{completedMatches.length}</strong> of <strong>{matches.length}</strong> matches completed</p>
          <p className="progress-percentage">{Math.round((completedMatches.length / matches.length) * 100)}% Complete</p>
        </div>
        {teamSearchFilter && (
          <div className="filtered-progress">
            <p><em>Showing results filtered by: "{teamSearchFilter}"</em></p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResultsManagement;

