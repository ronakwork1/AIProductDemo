import React, { useState } from 'react';
import './App.css';
import './enhanced-styles.css';
import TeamManagement from './components/TeamManagement';
import TournamentDisplay from './components/TournamentDisplay';
import ResultsManagement from './components/ResultsManagement';
import TournamentOrganizer from './components/TournamentOrganizer';
import AIChat from './components/AIChat';
import { Team, Match, CourtAssignment } from './types';
import { generateTournamentMatches } from './utils/matchmaking';

// Load data from localStorage
const loadAppData = () => {
  try {
    const savedCourtAssignments = localStorage.getItem('pickleball_court_assignments');
    return {
      courtAssignments: savedCourtAssignments ? JSON.parse(savedCourtAssignments) : []
    };
  } catch (error) {
    console.error('Error loading app data from localStorage:', error);
    return {
      courtAssignments: []
    };
  }
};

function App() {
  const savedAppData = loadAppData();

  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [courtAssignments, setCourtAssignments] = useState<CourtAssignment[]>(savedAppData.courtAssignments);
  const [currentView, setCurrentView] = useState<'teams' | 'tournament' | 'results' | 'organizer' | 'ai-chat'>('teams');

  const handleTeamsUpdate = (updatedTeams: Team[]) => {
    setTeams(updatedTeams);
    // Clear matches when teams change
    setMatches([]);
    // Clear court assignments when teams change
    setCourtAssignments([]);

    // Reset AI chat user identification when teams change
    try {
      localStorage.removeItem('pickleball_user_context');
      localStorage.removeItem('pickleball_user_identified');
      localStorage.removeItem('pickleball_court_availability');
      localStorage.removeItem('pickleball_court_assignments');
      console.log('AI chat user identification reset due to team changes');
    } catch (error) {
      console.error('Error clearing localStorage:', error);
    }
  };

  const handleGenerateMatches = () => {
    const newMatches = generateTournamentMatches(teams);
    setMatches(newMatches);
    setCurrentView('tournament');
  };

  const handleMatchUpdate = (updatedMatches: Match[]) => {
    // Check if any matches were completed and free their courts
    const newlyCompletedMatches = updatedMatches.filter(updatedMatch => {
      const oldMatch = matches.find(m => m.id === updatedMatch.id);
      return updatedMatch.result && (!oldMatch || !oldMatch.result);
    });

    // Free courts for newly completed matches by removing them from court assignments
    if (newlyCompletedMatches.length > 0) {
      const updatedCourtAssignments = courtAssignments.filter(assignment => {
        const isCompleted = newlyCompletedMatches.some(match => match.id === assignment.matchId);
        if (isCompleted) {
          console.log(`Match ${assignment.matchId} completed - freeing court ${assignment.courtNumber}`);
        }
        return !isCompleted; // Keep only assignments for matches that are not completed
      });

      if (updatedCourtAssignments.length !== courtAssignments.length) {
        setCourtAssignments(updatedCourtAssignments);
      }
    }

    setMatches(updatedMatches);
  };

  const handleCourtAssignmentsUpdate = (assignments: CourtAssignment[]) => {
    console.log('App: Updating court assignments:', assignments);
    console.log('App: Current court assignments before update:', courtAssignments);
    setCourtAssignments(assignments);
    console.log('App: Court assignments updated successfully');
  };

  // Save court assignments to localStorage
  React.useEffect(() => {
    try {
      localStorage.setItem('pickleball_court_assignments', JSON.stringify(courtAssignments));
    } catch (error) {
      console.error('Error saving court assignments to localStorage:', error);
    }
  }, [courtAssignments]);

  const canGenerateMatches = teams.length >= 2 && 
    teams.every(team => {
      const hasMensPairs = (team.mensDoublesPairs && team.mensDoublesPairs.length > 0) || false;
      const hasMixedPairs = (team.mixedDoublesPairs && team.mixedDoublesPairs.length > 0) || false;
      return hasMensPairs || hasMixedPairs; // At least one type of pairing must be set
    });

  return (
    <div className="App">
      <header className="app-header">
        <h1>🏓 Pickleball Tournament Scheduler</h1>
        <nav className="nav-tabs">
          <button 
            className={currentView === 'teams' ? 'active' : ''}
            onClick={() => setCurrentView('teams')}
          >
            Team Management
          </button>
          <button 
            className={currentView === 'tournament' ? 'active' : ''}
            onClick={() => setCurrentView('tournament')}
          >
            Tournament Schedule
          </button>
          <button 
            className={currentView === 'results' ? 'active' : ''}
            onClick={() => setCurrentView('results')}
            disabled={matches.length === 0}
          >
            Results & Rankings
          </button>
          <button
            className={currentView === 'organizer' ? 'active' : ''}
            onClick={() => setCurrentView('organizer')}
            disabled={matches.length === 0}
          >
            Tournament Organizer
          </button>
          <button
            className={currentView === 'ai-chat' ? 'active' : ''}
            onClick={() => setCurrentView('ai-chat')}
            disabled={matches.length === 0}
          >
            🤖 AI Strategy Coach
          </button>
        </nav>
      </header>

      <main className="main-content">
        {currentView === 'teams' ? (
          <TeamManagement 
            teams={teams} 
            onTeamsUpdate={handleTeamsUpdate}
          />
        ) : currentView === 'tournament' ? (
          <TournamentDisplay 
            matches={matches}
            onGenerateMatches={handleGenerateMatches}
            canGenerateMatches={canGenerateMatches}
          />
        ) : currentView === 'results' ? (
          <ResultsManagement
            matches={matches}
            onMatchUpdate={handleMatchUpdate}
          />
        ) : currentView === 'ai-chat' ? (
          <AIChat
            key={teams.map(t => t.id).join(',')} // Reset component when teams change
            teams={teams}
            matches={matches}
            courtAssignments={courtAssignments}
            onMatchUpdate={handleMatchUpdate}
            onCourtAssignmentsUpdate={handleCourtAssignmentsUpdate}
          />
        ) : (
          <TournamentOrganizer
            teams={teams}
            matches={matches}
            courtAssignments={courtAssignments}
            onCourtAssignmentsUpdate={handleCourtAssignmentsUpdate}
          />
        )}
      </main>
    </div>
  );
}

export default App;
