import React, { useState } from 'react';
import { Team, Player } from '../types';

interface TeammatePairingProps {
  team: Team;
  onTeamUpdate: (updatedTeam: Team) => void;
  onClose: () => void;
}

const TeammatePairing: React.FC<TeammatePairingProps> = ({ team, onTeamUpdate, onClose }) => {
  const [mensDoublesPairs, setMensDoublesPairs] = useState(team.mensDoublesPairs || []);
  const [mixedDoublesPairs, setMixedDoublesPairs] = useState(team.mixedDoublesPairs || []);
  const [selectedPlayers, setSelectedPlayers] = useState<{[key: string]: boolean}>({});

  const mensDoublesPlayers = team.players.filter(p => p.role === 'mens_doubles');
  const mixedDoublesMales = team.players.filter(p => p.role === 'mixed_doubles' && p.gender === 'male');
  const mixedDoublesFemales = team.players.filter(p => p.gender === 'female');

  // Helper functions to check if a player is already paired
  const isPlayerPaired = (playerId: string): boolean => {
    return mensDoublesPairs.some(pair => pair.player1Id === playerId || pair.player2Id === playerId) ||
           mixedDoublesPairs.some(pair => pair.maleId === playerId || pair.femaleId === playerId);
  };

  const getAvailableMensDoublesPlayers = (): Player[] => {
    return mensDoublesPlayers.filter(player => !isPlayerPaired(player.id));
  };

  const getAvailableMixedMales = (): Player[] => {
    return mixedDoublesMales.filter(player => !isPlayerPaired(player.id));
  };

  const getAvailableMixedFemales = (): Player[] => {
    return mixedDoublesFemales.filter(player => !isPlayerPaired(player.id));
  };

  const togglePlayerSelection = (playerId: string) => {
    setSelectedPlayers(prev => ({
      ...prev,
      [playerId]: !prev[playerId]
    }));
  };

  const createMensDoublesPair = () => {
    const selectedPlayerIds = Object.keys(selectedPlayers).filter(id => selectedPlayers[id]);
    const selectedMensPlayers = selectedPlayerIds.filter(id => 
      mensDoublesPlayers.some(p => p.id === id) && !isPlayerPaired(id)
    );

    if (selectedMensPlayers.length !== 2) {
      alert('Please select exactly 2 men\'s doubles players to create a pair');
      return;
    }

    if (mensDoublesPairs.length >= 1) {
      alert('Only one men\'s doubles pair allowed per team');
      return;
    }

    setMensDoublesPairs([...mensDoublesPairs, { 
      player1Id: selectedMensPlayers[0], 
      player2Id: selectedMensPlayers[1] 
    }]);
    
    // Clear selections
    setSelectedPlayers({});
  };

  const createMixedDoublesPair = () => {
    const selectedPlayerIds = Object.keys(selectedPlayers).filter(id => selectedPlayers[id]);
    const selectedMales = selectedPlayerIds.filter(id => 
      mixedDoublesMales.some(p => p.id === id) && !isPlayerPaired(id)
    );
    const selectedFemales = selectedPlayerIds.filter(id => 
      mixedDoublesFemales.some(p => p.id === id) && !isPlayerPaired(id)
    );

    if (selectedMales.length !== 1 || selectedFemales.length !== 1) {
      alert('Please select exactly 1 male and 1 female player to create a mixed doubles pair');
      return;
    }

    if (mixedDoublesPairs.length >= 2) {
      alert('Maximum two mixed doubles pairs allowed per team');
      return;
    }

    setMixedDoublesPairs([...mixedDoublesPairs, { 
      maleId: selectedMales[0], 
      femaleId: selectedFemales[0] 
    }]);
    
    // Clear selections
    setSelectedPlayers({});
  };

  const removeMensDoublesPair = (index: number) => {
    setMensDoublesPairs(mensDoublesPairs.filter((_, i) => i !== index));
  };

  const removeMixedDoublesPair = (index: number) => {
    setMixedDoublesPairs(mixedDoublesPairs.filter((_, i) => i !== index));
  };

  const savePairings = () => {
    // Validate that all pairs are complete
    const incompleteMensPairs = mensDoublesPairs.some(pair => !pair.player1Id || !pair.player2Id);
    const incompleteMixedPairs = mixedDoublesPairs.some(pair => !pair.maleId || !pair.femaleId);
    
    if (incompleteMensPairs || incompleteMixedPairs) {
      alert('Please complete all teammate pairings before saving');
      return;
    }

    // Check for duplicate player assignments
    const allAssignedPlayers = new Set();
    mensDoublesPairs.forEach(pair => {
      allAssignedPlayers.add(pair.player1Id);
      allAssignedPlayers.add(pair.player2Id);
    });
    mixedDoublesPairs.forEach(pair => {
      allAssignedPlayers.add(pair.maleId);
      allAssignedPlayers.add(pair.femaleId);
    });

    if (allAssignedPlayers.size !== mensDoublesPairs.length * 2 + mixedDoublesPairs.length * 2) {
      alert('Each player can only be assigned to one pair');
      return;
    }

    const updatedTeam: Team = {
      ...team,
      mensDoublesPairs,
      mixedDoublesPairs
    };

    onTeamUpdate(updatedTeam);
    onClose();
  };



  const PlayerCard: React.FC<{ player: Player; category: string }> = ({ player, category }) => {
    const isSelected = selectedPlayers[player.id];
    const isPaired = isPlayerPaired(player.id);
    
    return (
      <div 
        className={`player-card ${isSelected ? 'selected' : ''} ${isPaired ? 'paired' : ''} ${category}`}
        onClick={() => !isPaired && togglePlayerSelection(player.id)}
      >
        <div className="player-avatar">
          {player.gender === 'male' ? '👨' : '👩'}
        </div>
        <div className="player-info">
          <div className="player-name">{player.name}</div>
          <div className="player-details">
            {player.gender === 'male' ? 'Male' : 'Female'}
            {player.name === team.captainName && <span className="captain-indicator">⭐ Captain</span>}
          </div>
        </div>
        {isPaired && <div className="paired-indicator">✅</div>}
      </div>
    );
  };

  const PairDisplay: React.FC<{ 
    pair: any; 
    index: number; 
    type: 'mens' | 'mixed'; 
    onRemove: (index: number) => void 
  }> = ({ pair, index, type, onRemove }) => {
    const player1 = type === 'mens' 
      ? team.players.find(p => p.id === pair.player1Id)
      : team.players.find(p => p.id === pair.maleId);
    const player2 = type === 'mens' 
      ? team.players.find(p => p.id === pair.player2Id)
      : team.players.find(p => p.id === pair.femaleId);

    return (
      <div className="pair-display">
        <div className="pair-players">
          <div className="paired-player">
            <div className="player-avatar">{player1?.gender === 'male' ? '👨' : '👩'}</div>
            <span>{player1?.name}</span>
          </div>
          <div className="pair-connector-visual">🤝</div>
          <div className="paired-player">
            <div className="player-avatar">{player2?.gender === 'male' ? '👨' : '👩'}</div>
            <span>{player2?.name}</span>
          </div>
        </div>
        <button onClick={() => onRemove(index)} className="remove-pair-btn-modern">
          🗑️
        </button>
      </div>
    );
  };

  return (
    <div className="teammate-pairing-overlay">
      <div className="teammate-pairing-modal-modern">
        <div className="modal-header-modern">
          <div className="header-content">
            <h3>🎾 Set Teammate Pairings</h3>
            <p className="team-subtitle">Team: <strong>{team.captainName}</strong></p>
          </div>
          <button onClick={onClose} className="close-btn-modern">✕</button>
        </div>

        <div className="pairing-content-modern">
          {/* Instructions */}
          <div className="instructions-card">
            <h4>📋 How to Create Pairs</h4>
            <div className="instructions-grid">
              <div className="instruction-item">
                <span className="instruction-icon">1️⃣</span>
                <span>Click players to select them</span>
              </div>
              <div className="instruction-item">
                <span className="instruction-icon">2️⃣</span>
                <span>Click "Create Pair" when ready</span>
              </div>
              <div className="instruction-item">
                <span className="instruction-icon">3️⃣</span>
                <span>Review and save your pairings</span>
              </div>
            </div>
          </div>

          {/* Men's Doubles Section */}
          {mensDoublesPlayers.length > 0 && (
            <div className="pairing-section-modern">
              <div className="section-header">
                <h4>👥 Men's Doubles Pairs</h4>
                <p className="section-description">Select 2 male players to form a doubles team</p>
              </div>
              
              {/* Available Players */}
              <div className="players-selection">
                <h5>Available Players ({getAvailableMensDoublesPlayers().length})</h5>
                <div className="players-grid">
                  {getAvailableMensDoublesPlayers().map(player => (
                    <PlayerCard key={player.id} player={player} category="mens" />
                  ))}
                  {getAvailableMensDoublesPlayers().length === 0 && (
                    <div className="no-players-message">
                      All men's doubles players are already paired! 🎉
                    </div>
                  )}
                </div>
                
                {getAvailableMensDoublesPlayers().length >= 2 && (
                  <div className="create-pair-section">
                    <button 
                      onClick={createMensDoublesPair}
                      className="create-pair-btn"
                      disabled={Object.values(selectedPlayers).filter(Boolean).length !== 2 || mensDoublesPairs.length >= 1}
                    >
                      ➕ Create Men's Doubles Pair
                    </button>
                    <p className="selection-hint">
                      Select exactly 2 players ({Object.values(selectedPlayers).filter(Boolean).length}/2 selected)
                    </p>
                  </div>
                )}
              </div>

              {/* Current Pairs */}
              {mensDoublesPairs.length > 0 && (
                <div className="current-pairs">
                  <h5>✅ Created Pairs</h5>
                  {mensDoublesPairs.map((pair, index) => (
                    <PairDisplay 
                      key={index} 
                      pair={pair} 
                      index={index} 
                      type="mens" 
                      onRemove={removeMensDoublesPair} 
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Mixed Doubles Section */}
          {(mixedDoublesMales.length > 0 && mixedDoublesFemales.length > 0) && (
            <div className="pairing-section-modern">
              <div className="section-header">
                <h4>🤝 Mixed Doubles Pairs</h4>
                <p className="section-description">Select 1 male and 1 female player to form a mixed doubles team</p>
              </div>
              
              {/* Available Players */}
              <div className="players-selection">
                <div className="mixed-players-container">
                  <div className="gender-group">
                    <h5>Available Male Players ({getAvailableMixedMales().length})</h5>
                    <div className="players-grid">
                      {getAvailableMixedMales().map(player => (
                        <PlayerCard key={player.id} player={player} category="mixed-male" />
                      ))}
                    </div>
                  </div>
                  
                  <div className="gender-group">
                    <h5>Available Female Players ({getAvailableMixedFemales().length})</h5>
                    <div className="players-grid">
                      {getAvailableMixedFemales().map(player => (
                        <PlayerCard key={player.id} player={player} category="mixed-female" />
                      ))}
                    </div>
                  </div>
                </div>
                
                {getAvailableMixedMales().length > 0 && getAvailableMixedFemales().length > 0 && (
                  <div className="create-pair-section">
                    <button 
                      onClick={createMixedDoublesPair}
                      className="create-pair-btn mixed"
                      disabled={mixedDoublesPairs.length >= 2}
                    >
                      ➕ Create Mixed Doubles Pair
                    </button>
                    <p className="selection-hint">
                      Select 1 male and 1 female player 
                      ({Object.keys(selectedPlayers).filter(id => selectedPlayers[id] && mixedDoublesMales.some(p => p.id === id)).length} male, {Object.keys(selectedPlayers).filter(id => selectedPlayers[id] && mixedDoublesFemales.some(p => p.id === id)).length} female selected)
                    </p>
                  </div>
                )}
              </div>

              {/* Current Pairs */}
              {mixedDoublesPairs.length > 0 && (
                <div className="current-pairs">
                  <h5>✅ Created Pairs</h5>
                  {mixedDoublesPairs.map((pair, index) => (
                    <PairDisplay 
                      key={index} 
                      pair={pair} 
                      index={index} 
                      type="mixed" 
                      onRemove={removeMixedDoublesPair} 
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Summary Section */}
          {(mensDoublesPairs.length > 0 || mixedDoublesPairs.length > 0) && (
            <div className="pairings-summary-modern">
              <h4>📊 Pairing Summary</h4>
              <div className="summary-stats">
                <div className="summary-stat">
                  <span className="stat-label">Men's Doubles Pairs:</span>
                  <span className="stat-value">{mensDoublesPairs.length}/1</span>
                </div>
                <div className="summary-stat">
                  <span className="stat-label">Mixed Doubles Pairs:</span>
                  <span className="stat-value">{mixedDoublesPairs.length}/2</span>
                </div>
                <div className="summary-stat">
                  <span className="stat-label">Players Paired:</span>
                  <span className="stat-value">
                    {mensDoublesPairs.length * 2 + mixedDoublesPairs.length * 2}/{team.players.length}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer-modern">
          <button onClick={onClose} className="cancel-btn-modern">Cancel</button>
          <button 
            onClick={savePairings} 
            className="save-pairings-btn-modern"
            disabled={mensDoublesPairs.length === 0 && mixedDoublesPairs.length === 0}
          >
            💾 Save Pairings
          </button>
        </div>
      </div>
    </div>
  );
};

export default TeammatePairing;

