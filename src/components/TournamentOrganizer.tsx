import React, { useEffect } from 'react';
import { Team, Match, CourtAssignment } from '../types';

interface TournamentOrganizerProps {
  teams: Team[];
  matches: Match[];
  courtAssignments: CourtAssignment[];
  onCourtAssignmentsUpdate: (assignments: CourtAssignment[]) => void;
}

const TournamentOrganizer: React.FC<TournamentOrganizerProps> = ({
  teams,
  matches,
  courtAssignments,
  onCourtAssignmentsUpdate
}) => {
  console.log('TournamentOrganizer received court assignments:', courtAssignments);
  console.log('TournamentOrganizer received matches:', matches);

  // Debug: Log when court assignments change
  useEffect(() => {
    console.log('TournamentOrganizer: court assignments updated:', courtAssignments);
  }, [courtAssignments]);



  return (
    <div className="tournament-organizer">
      <h2>Tournament Organizer Dashboard</h2>

      {matches.length === 0 ? (
        <div className="no-matches-organizer">
          <p>No matches have been generated yet. Please generate matches first in the Tournament Schedule tab.</p>
        </div>
      ) : (
        <>
          {/* All Matches with Status */}
          <div className="court-assignments">
            <h3>Tournament Matches</h3>
            <div className="schedule-grid">
              {matches.map(match => {
                const assignment = courtAssignments.find(a => a.matchId === match.id);
                const isPending = !assignment && !match.result; // Not assigned and not completed
                const isInProgress = assignment && !match.result; // Assigned but not completed
                const isCompleted = match.result; // Has a result

                console.log(`Match ${match.id}: ${match.team1Name} vs ${match.team2Name}`);
                console.log(`  - Assignment found:`, assignment);
                console.log(`  - Is pending: ${isPending}, in progress: ${isInProgress}, completed: ${isCompleted}`);

                return (
                  <div key={match.id} className={`schedule-item ${isPending ? 'pending' : isInProgress ? 'in-progress' : isCompleted ? 'completed' : ''}`}>
                    <div className="match-info">
                      <h4>
                        {match.type === 'mens_doubles' ? "Men's Doubles" : "Mixed Doubles"}
                        {isPending && <span className="status-badge pending">⏳ Pending</span>}
                        {isInProgress && <span className="status-badge in-progress">🔴 In Progress - Court {assignment?.courtNumber}</span>}
                        {isCompleted && <span className="status-badge completed">✅ Completed</span>}
                      </h4>
                      <p>{match.team1Name} vs {match.team2Name}</p>
                      {match.result && (
                        <p className="match-result">Final Score: {match.result.team1Score} - {match.result.team2Score}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default TournamentOrganizer;

