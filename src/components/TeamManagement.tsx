import React, { useState } from 'react';
import { Team, Player } from '../types';
import { v4 as uuidv4 } from 'uuid';
import TeammatePairing from './TeammatePairing';

interface TeamManagementProps {
  teams: Team[];
  onTeamsUpdate: (teams: Team[]) => void;
}

const TeamManagement: React.FC<TeamManagementProps> = ({ teams, onTeamsUpdate }) => {
  const [newTeam, setNewTeam] = useState<Partial<Team>>({
    captainName: '',
    captainGender: 'male',
    players: []
  });
  const [captainRole, setCaptainRole] = useState<'mens_doubles' | 'mixed_doubles'>('mens_doubles');
  const [pairingTeam, setPairingTeam] = useState<Team | null>(null);
  const [newPlayer, setNewPlayer] = useState<Partial<Player>>({
    name: '',
    gender: 'male',
    role: 'mens_doubles'
  });

  const addPlayer = () => {
    if (!newPlayer.name) return;
    
    // Validate role constraints
    const currentPlayers = newTeam.players || [];
    if (newPlayer.gender === 'male' && newPlayer.role) {
      const existingMensDoublesCount = currentPlayers.filter(p => p.role === 'mens_doubles').length;
      const existingMixedDoublesCount = currentPlayers.filter(p => p.role === 'mixed_doubles' && p.gender === 'male').length;
      
      if (newPlayer.role === 'mens_doubles' && existingMensDoublesCount >= 2) {
        alert('Maximum 2 players can be assigned to men\'s doubles per team');
        return;
      }
      if (newPlayer.role === 'mixed_doubles' && existingMixedDoublesCount >= 4) {
        alert('Maximum 4 male players can be assigned to mixed doubles per team');
        return;
      }
    }
    
    if (newPlayer.gender === 'female') {
      const existingFemaleCount = currentPlayers.filter(p => p.gender === 'female').length;
      if (existingFemaleCount >= 4) {
        alert('Maximum 4 female players per team (all play mixed doubles)');
        return;
      }
    }
    
    const player: Player = {
      id: uuidv4(),
      name: newPlayer.name,
      gender: newPlayer.gender as 'male' | 'female',
      role: newPlayer.gender === 'female' ? 'mixed_doubles' : newPlayer.role as 'mens_doubles' | 'mixed_doubles'
    };
    
    setNewTeam(prev => ({
      ...prev,
      players: [...(prev.players || []), player]
    }));
    
    setNewPlayer({ name: '', gender: 'male', role: 'mens_doubles' });
  };

  const removePlayer = (playerId: string) => {
    setNewTeam(prev => ({
      ...prev,
      players: (prev.players || []).filter(p => p.id !== playerId)
    }));
  };

  const saveTeam = () => {
    if (!newTeam.captainName || !newTeam.captainGender) {
      alert('Please enter a captain name and gender');
      return;
    }
    
    // Create captain as a player
    const captainPlayer: Player = {
      id: uuidv4(),
      name: newTeam.captainName,
      gender: newTeam.captainGender,
      role: newTeam.captainGender === 'female' ? 'mixed_doubles' : captainRole
    };
    
    // Include captain in the players list
    const allPlayers = [captainPlayer, ...(newTeam.players || [])];
    
    const team: Team = {
      id: uuidv4(),
      captainName: newTeam.captainName,
      captainGender: newTeam.captainGender,
      players: allPlayers
    };
    
    onTeamsUpdate([...teams, team]);
    setNewTeam({ captainName: '', captainGender: 'male', players: [] });
    setCaptainRole('mens_doubles');
  };

  const deleteTeam = (teamId: string) => {
    onTeamsUpdate(teams.filter(team => team.id !== teamId));
  };

  const handleTeamUpdate = (updatedTeam: Team) => {
    const updatedTeams = teams.map(team => 
      team.id === updatedTeam.id ? updatedTeam : team
    );
    onTeamsUpdate(updatedTeams);
  };

  return (
    <div className="team-management">
      <h2>Team Management</h2>
      
      {/* Existing Teams */}
      <div className="existing-teams">
        <h3>Registered Teams ({teams.length})</h3>
        {teams.map(team => (
          <div key={team.id} className="team-card">
            <div className="team-header">
              <h4>Captain: {team.captainName} ({team.captainGender})</h4>
              <div className="team-actions">
                <button 
                  onClick={() => setPairingTeam(team)}
                  className="pairing-btn"
                >
                  Set Teammates
                </button>
                <button 
                  onClick={() => deleteTeam(team.id)}
                  className="delete-btn"
                >
                  Delete Team
                </button>
              </div>
            </div>
            <div className="players-list">
              <strong>Total Players ({team.players.length}):</strong>
              <ul>
                {team.players.map(player => (
                  <li key={player.id}>
                    {player.name} ({player.gender}) - {player.role?.replace('_', ' ') || 'Mixed Doubles'}
                    {player.name === team.captainName && <span className="captain-badge">Captain</span>}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>

      {/* Add New Team */}
      <div className="add-team">
        <h3>Add New Team</h3>
        
        <div className="captain-input">
          <label>
            Captain Name:
            <input
              type="text"
              value={newTeam.captainName || ''}
              onChange={(e) => setNewTeam(prev => ({ ...prev, captainName: e.target.value }))}
              placeholder="Enter captain name"
            />
          </label>
          <label>
            Captain Gender:
            <select
              value={newTeam.captainGender || 'male'}
              onChange={(e) => {
                const gender = e.target.value as 'male' | 'female';
                setNewTeam(prev => ({ ...prev, captainGender: gender }));
                if (gender === 'female') {
                  setCaptainRole('mixed_doubles');
                } else {
                  setCaptainRole('mens_doubles');
                }
              }}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </label>
          {newTeam.captainGender === 'male' && (
            <label>
              Captain Role:
              <select
                value={captainRole}
                onChange={(e) => setCaptainRole(e.target.value as 'mens_doubles' | 'mixed_doubles')}
              >
                <option value="mens_doubles">Men's Doubles</option>
                <option value="mixed_doubles">Mixed Doubles</option>
              </select>
            </label>
          )}
        </div>

        <div className="add-player">
          <h4>Add Players</h4>
          <div className="player-input">
            <input
              type="text"
              value={newPlayer.name || ''}
              onChange={(e) => setNewPlayer(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Player name"
            />
            <select
              value={newPlayer.gender || 'male'}
              onChange={(e) => setNewPlayer(prev => ({ 
                ...prev, 
                gender: e.target.value as 'male' | 'female',
                role: e.target.value === 'female' ? 'mixed_doubles' : 'mens_doubles'
              }))}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
            {newPlayer.gender === 'male' && (
              <select
                value={newPlayer.role || 'mens_doubles'}
                onChange={(e) => setNewPlayer(prev => ({ ...prev, role: e.target.value as 'mens_doubles' | 'mixed_doubles' }))}
              >
                <option value="mens_doubles">Men's Doubles</option>
                <option value="mixed_doubles">Mixed Doubles</option>
              </select>
            )}
            <button onClick={addPlayer}>Add Player</button>
          </div>
        </div>

        {/* Current Team Players */}
        {newTeam.players && newTeam.players.length > 0 && (
          <div className="current-players">
            <h4>Team Players:</h4>
            <ul>
              {newTeam.players.map(player => (
                <li key={player.id}>
                  {player.name} ({player.gender}) - {player.role?.replace('_', ' ') || 'Mixed Doubles'}
                  <button 
                    onClick={() => removePlayer(player.id)}
                    className="remove-player-btn"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <button 
          onClick={saveTeam}
          className="save-team-btn"
          disabled={!newTeam.captainName || !newTeam.players || newTeam.players.length === 0}
        >
          Save Team
        </button>
      </div>

      {/* Teammate Pairing Modal */}
      {pairingTeam && (
        <TeammatePairing 
          team={pairingTeam}
          onTeamUpdate={handleTeamUpdate}
          onClose={() => setPairingTeam(null)}
        />
      )}
    </div>
  );
};

export default TeamManagement;
