import React, { useState, useRef, useEffect } from 'react';
import { Team, Match, Court, CourtAvailability, CourtAssignment } from '../types';

interface AIChatProps {
  teams: Team[];
  matches: Match[];
  courtAssignments: CourtAssignment[];
  onMatchUpdate?: (updatedMatches: Match[]) => void;
  onCourtAssignmentsUpdate?: (assignments: CourtAssignment[]) => void;
}

interface UserContext {
  userType: 'organizer' | 'team_captain' | 'teammate' | null;
  selectedTeam: string | null;
}

interface ChatMessage {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
}

interface QuickQuestion {
  id: string;
  text: string;
  category: 'standings' | 'strategy' | 'predictions' | 'courts';
}

// Load data from localStorage
const loadFromLocalStorage = () => {
  try {
    const savedUserContext = localStorage.getItem('pickleball_user_context');
    const savedCourtAvailability = localStorage.getItem('pickleball_court_availability');
    const savedUserIdentified = localStorage.getItem('pickleball_user_identified');

    // If no user context is saved, reset to initial state
    if (!savedUserContext || !savedUserIdentified) {
      return {
        userContext: { userType: null, selectedTeam: null },
        courtAvailability: {
          totalCourts: 4,
          availableCourts: 4,
          courts: Array.from({ length: 4 }, (_, i) => ({
            id: `court-${i + 1}`,
            number: i + 1,
            isAvailable: true
          })),
          lastUpdated: new Date()
        },
        userIdentified: false
      };
    }

    // Parse court availability and ensure lastUpdated is a Date object
    let courtAvailability = {
      totalCourts: 4,
      availableCourts: 4,
      courts: Array.from({ length: 4 }, (_, i) => ({
        id: `court-${i + 1}`,
        number: i + 1,
        isAvailable: true
      })),
      lastUpdated: new Date()
    };

    if (savedCourtAvailability) {
      const parsed = JSON.parse(savedCourtAvailability);
      courtAvailability = {
        ...parsed,
        lastUpdated: parsed.lastUpdated ? new Date(parsed.lastUpdated) : new Date()
      };
    }

    return {
      userContext: JSON.parse(savedUserContext),
      courtAvailability,
      userIdentified: JSON.parse(savedUserIdentified)
    };
  } catch (error) {
    console.error('Error loading from localStorage:', error);
    return {
      userContext: { userType: null, selectedTeam: null },
      courtAvailability: {
        totalCourts: 4,
        availableCourts: 4,
        courts: Array.from({ length: 4 }, (_, i) => ({
          id: `court-${i + 1}`,
          number: i + 1,
          isAvailable: true
        })),
        lastUpdated: new Date()
      },
      userIdentified: false
    };
  }
};

const AIChat: React.FC<AIChatProps> = ({ teams, matches, courtAssignments, onMatchUpdate, onCourtAssignmentsUpdate }) => {
  const savedData = loadFromLocalStorage();

  const [userContext, setUserContext] = useState<UserContext>(savedData.userContext);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      content: "🏓 **Welcome to Pickleball Tournament AI Assistant!**\n\nTo provide you with the most relevant features and advice, I need to know your role:\n\n**🎯 Tournament Organizer**\n• Court management and scheduling\n• Real-time tournament oversight\n• Player assignment suggestions\n\n**👥 Team Captain**\n• Strategic tournament analysis\n• Team performance insights\n• Match predictions and planning\n\n**🤝 Teammate**\n• Basic tournament information\n• Schedule viewing\n• General tournament updates",
      isUser: false,
      timestamp: new Date()
    },
    {
      id: '2',
      content: "❓ **Please tell me your role:**\n• Say 'I am the tournament organizer'\n• Say 'I am a team captain' \n• Say 'I am a teammate'\n\nOr simply tell me your team name (e.g., 'I'm John from Team A')",
      isUser: false,
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Court availability management - load from localStorage
  const [courtAvailability, setCourtAvailability] = useState<CourtAvailability>(savedData.courtAvailability);

  // Modal states
  const [showCourtSuggestionsModal, setShowCourtSuggestionsModal] = useState(false);
  const [showCourtStatusModal, setShowCourtStatusModal] = useState(false);
  const [currentSuggestions, setCurrentSuggestions] = useState<any[]>([]);

  // User identification state - load from localStorage
  const [userIdentified, setUserIdentified] = useState<boolean>(savedData.userIdentified);

  // Court freeing notification
  const [courtFreedNotification, setCourtFreedNotification] = useState<string | null>(null);

  // Result entry modal state
  const [showResultEntryModal, setShowResultEntryModal] = useState(false);
  const [selectedMatchForResult, setSelectedMatchForResult] = useState<Match | null>(null);
  const [resultTeam1Score, setResultTeam1Score] = useState('');
  const [resultTeam2Score, setResultTeam2Score] = useState('');

  // Court management functions
  const updateCourtAvailability = (totalCourts: number, availableCourts: number) => {
    const courts: Court[] = Array.from({ length: totalCourts }, (_, i) => ({
      id: `court-${i + 1}`,
      number: i + 1,
      isAvailable: i < availableCourts
    }));

    setCourtAvailability({
      totalCourts,
      availableCourts,
      courts,
      lastUpdated: new Date()
    });
  };

  const markCourtBusy = (courtNumber: number, matchId?: string) => {
    setCourtAvailability(prev => ({
      ...prev,
      courts: prev.courts.map(court =>
        court.number === courtNumber
          ? { ...court, isAvailable: false, currentMatch: matchId }
          : court
      ),
      availableCourts: prev.availableCourts - 1,
      lastUpdated: new Date()
    }));
  };

  const markCourtAvailable = (courtNumber: number, showNotification: boolean = false) => {
    setCourtAvailability(prev => ({
      ...prev,
      courts: prev.courts.map(court =>
        court.number === courtNumber
          ? { ...court, isAvailable: true, currentMatch: undefined }
          : court
      ),
      availableCourts: prev.availableCourts + 1,
      lastUpdated: new Date()
    }));

    if (showNotification) {
      setCourtFreedNotification(`Court ${courtNumber} has been freed!`);
      setTimeout(() => setCourtFreedNotification(null), 3000);
    }
  };

  const toggleCourtStatus = (courtNumber: number) => {
    setCourtAvailability(prev => {
      const court = prev.courts.find(c => c.number === courtNumber);
      if (!court) return prev;

      const newAvailableCourts = court.isAvailable
        ? prev.availableCourts - 1
        : prev.availableCourts + 1;

      return {
        ...prev,
        courts: prev.courts.map(c =>
          c.number === courtNumber
            ? {
                ...c,
                isAvailable: !c.isAvailable,
                currentMatch: !c.isAvailable ? undefined : c.currentMatch
              }
            : c
        ),
        availableCourts: newAvailableCourts,
        lastUpdated: new Date()
      };
    });
  };

  const addCourt = () => {
    setCourtAvailability(prev => {
      const newCourtNumber = prev.totalCourts + 1;
      const newCourt: Court = {
        id: `court-${newCourtNumber}`,
        number: newCourtNumber,
        isAvailable: true
      };

      return {
        ...prev,
        totalCourts: newCourtNumber,
        availableCourts: prev.availableCourts + 1,
        courts: [...prev.courts, newCourt],
        lastUpdated: new Date()
      };
    });
  };

  const removeCourt = (courtNumber: number) => {
    setCourtAvailability(prev => {
      const courtToRemove = prev.courts.find(c => c.number === courtNumber);
      if (!courtToRemove) return prev;

      const wasAvailable = courtToRemove.isAvailable;

      return {
        ...prev,
        totalCourts: prev.totalCourts - 1,
        availableCourts: wasAvailable ? prev.availableCourts - 1 : prev.availableCourts,
        courts: prev.courts
          .filter(court => court.number !== courtNumber)
          .map((court, index) => ({
            ...court,
            number: index + 1
          })),
        lastUpdated: new Date()
      };
    });
  };



  // Get court assignment for a match
  const getCourtForMatch = (matchId: string) => {
    return courtAssignments.find(a => a.matchId === matchId);
  };

  // Get next matches that should be scheduled
  const getNextScheduledMatches = (count: number = courtAvailability.availableCourts) => {
    // Filter matches that are truly pending: not completed AND not already assigned to a court
    const pendingMatches = matches.filter(match => {
      const notCompleted = !match.result;
      const notAssigned = !courtAssignments.some(assignment => assignment.matchId === match.id);
      return notCompleted && notAssigned;
    });

    console.log('Pending matches (not assigned, not completed):', pendingMatches.length, 'Available courts:', count);
    console.log('Court assignments:', courtAssignments);
    console.log('Matches filtered:', pendingMatches.map(m => ({ id: m.id, teams: `${m.team1Name} vs ${m.team2Name}` })));

    return pendingMatches.slice(0, count);
  };



  // Generate player suggestions for next courts
  const generateCourtSuggestions = () => {
    const availableCourts = courtAvailability.courts.filter(court => court.isAvailable);
    const nextMatches = getNextScheduledMatches(availableCourts.length);

    console.log('🔄 Generating court suggestions:', {
      availableCourts: availableCourts.length,
      nextMatches: nextMatches.length,
      totalMatches: matches.length,
      courtAssignments: courtAssignments.length
    });

    // If there are actual matches, use them
    if (nextMatches.length > 0) {
      console.log('✅ Using real matches for suggestions');
      return availableCourts.map((court, index) => {
        const match = nextMatches[index];
        if (!match) return null;

        console.log(`🏓 Court ${court.number} suggestion: ${match.id} - ${match.team1Name} vs ${match.team2Name}`);
        return {
          court,
          match,
          team1Captain: match.team1Captain,
          team2Captain: match.team2Captain,
          matchType: match.type === 'mens_doubles' ? "Men's Doubles" : "Mixed Doubles",
          players: `${match.team1Name} vs ${match.team2Name}`
        };
      }).filter(Boolean);
    }

    // If no pending matches, return empty array (don't show sample suggestions)
    console.log('No pending matches available for scheduling');
    return [];
  };

  // Modal functions
  const openCourtSuggestionsModal = () => {
    if (userContext.userType !== 'organizer') {
      handleSendMessage("Who should play next on available courts?");
      return;
    }

    // Check if there are any truly pending matches (not assigned and not completed)
    const trulyPendingMatches = matches.filter(match => {
      const notCompleted = !match.result;
      const notAssigned = !courtAssignments.some(assignment => assignment.matchId === match.id);
      return notCompleted && notAssigned;
    });

    if (trulyPendingMatches.length === 0) {
      const assignedMatches = matches.filter(match =>
        !match.result && courtAssignments.some(assignment => assignment.matchId === match.id)
      );

      if (assignedMatches.length > 0) {
        handleSendMessage(`All pending matches are already assigned to courts. ${assignedMatches.length} match(es) are currently in progress. Check the Tournament Schedule to see their status.`);
      } else {
        handleSendMessage("There are no pending matches to schedule. Please generate tournament matches first in the Tournament Schedule tab.");
      }
      return;
    }

    const suggestions = generateCourtSuggestions();
    setCurrentSuggestions(suggestions);
    setShowCourtSuggestionsModal(true);
  };

  const openCourtStatusModal = () => {
    if (userContext.userType !== 'organizer') {
      handleSendMessage("What's the current court status?");
      return;
    }
    setShowCourtStatusModal(true);
  };

  const acceptCourtAssignment = (courtNumber: number, matchId?: string) => {
    console.log(`Accepting court assignment: court ${courtNumber}, match ${matchId}`);

    markCourtBusy(courtNumber, matchId);

    // Add this match to court assignments so TournamentOrganizer shows it as in progress
    if (matchId && onCourtAssignmentsUpdate) {
      // Check if assignment already exists for this match
      const existingAssignment = courtAssignments.find(a => a.matchId === matchId);
      console.log('Existing assignments before:', courtAssignments);
      console.log('Looking for existing assignment for matchId:', matchId);
      console.log('Found existing assignment:', existingAssignment);

      if (!existingAssignment) {
        const newAssignment: CourtAssignment = {
          matchId,
          courtNumber,
          timeSlot: new Date().toTimeString().slice(0, 5) // Current time
        };
        const updatedAssignments = [...courtAssignments, newAssignment];
        console.log('🎯 New assignment created:', newAssignment);
        console.log('📋 Updated court assignments:', updatedAssignments);
        console.log(`🚫 Match ${matchId} should now be excluded from future suggestions`);
        onCourtAssignmentsUpdate(updatedAssignments);
      } else {
        console.log('Assignment already exists for match:', matchId);
      }
    } else {
      console.log('Missing matchId or onCourtAssignmentsUpdate callback');
    }

    setShowCourtSuggestionsModal(false);
  };

  const closeModals = () => {
    setShowCourtSuggestionsModal(false);
    setShowCourtStatusModal(false);
    setShowResultEntryModal(false);
    setSelectedMatchForResult(null);
    setResultTeam1Score('');
    setResultTeam2Score('');
  };

  // Result entry functions
  const openResultEntryModal = (match: Match) => {
    setSelectedMatchForResult(match);
    setShowResultEntryModal(true);
  };

  const submitMatchResult = () => {
    if (!selectedMatchForResult || !onMatchUpdate) return;

    const score1 = parseInt(resultTeam1Score) || 0;
    const score2 = parseInt(resultTeam2Score) || 0;

    if (resultTeam1Score === '' || resultTeam2Score === '') {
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

    const winner: 'team1' | 'team2' = score1 > score2 ? 'team1' : 'team2';
    const result = {
      team1Score: score1,
      team2Score: score2,
      winner
    };

    const updatedMatches = matches.map(match =>
      match.id === selectedMatchForResult.id
        ? { ...match, result }
        : match
    );

    onMatchUpdate(updatedMatches);

    // Immediately free the court when result is recorded
    const assignment = courtAssignments.find(a => a.matchId === selectedMatchForResult.id);
    if (assignment) {
      const court = courtAvailability.courts.find(c => c.number === assignment.courtNumber);
      if (court && !court.isAvailable) {
        console.log(`Freeing court ${assignment.courtNumber} for completed match ${selectedMatchForResult.id}`);
        markCourtAvailable(assignment.courtNumber, true);

        // Also update the court assignments to remove this assignment from the global state
        if (onCourtAssignmentsUpdate) {
          const updatedAssignments = courtAssignments.filter(a => a.matchId !== selectedMatchForResult.id);
          onCourtAssignmentsUpdate(updatedAssignments);
        }
      }
    }

    closeModals();

    // Show success message
    setCourtFreedNotification(`✅ Match result recorded! Winner: ${winner === 'team1' ? selectedMatchForResult.team1Name : selectedMatchForResult.team2Name}`);
    setTimeout(() => setCourtFreedNotification(null), 4000);
  };

  const quickQuestions: QuickQuestion[] = [
    { id: 'standings', text: 'What are the current standings?', category: 'standings' },
    { id: 'wins-needed', text: 'How many more wins do we need for first place?', category: 'strategy' },
    { id: 'next-match', text: 'What if we lose our next match?', category: 'predictions' },
    { id: 'win-next', text: 'What if we win our next match?', category: 'predictions' },
    { id: 'best-strategy', text: 'What\'s the best strategy for our remaining games?', category: 'strategy' },
    { id: 'rivals', text: 'Who are our biggest rivals?', category: 'standings' },
    { id: 'court-status', text: 'What\'s the current court status?', category: 'courts' },
    { id: 'next-players', text: 'Who should play next on available courts?', category: 'courts' },
    { id: 'court-setup', text: 'How do I set up court availability?', category: 'courts' }
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Debug: Log messages when they change
  useEffect(() => {
    console.log('Messages updated:', messages);
  }, [messages]);

  // Save user context to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('pickleball_user_context', JSON.stringify(userContext));
    } catch (error) {
      console.error('Error saving user context to localStorage:', error);
    }
  }, [userContext]);

  // Save court availability to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('pickleball_court_availability', JSON.stringify(courtAvailability));
    } catch (error) {
      console.error('Error saving court availability to localStorage:', error);
    }
  }, [courtAvailability]);

  // Save user identified state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('pickleball_user_identified', JSON.stringify(userIdentified));
    } catch (error) {
      console.error('Error saving user identified state to localStorage:', error);
    }
  }, [userIdentified]);

  // Reset user identification when teams change
  useEffect(() => {
    // Check if localStorage has been cleared (indicating teams changed)
    const hasUserContext = localStorage.getItem('pickleball_user_context');
    const hasUserIdentified = localStorage.getItem('pickleball_user_identified');

    if (!hasUserContext || !hasUserIdentified) {
      console.log('Teams changed - resetting AI chat to initial state');
      setUserContext({ userType: null, selectedTeam: null });
      setUserIdentified(false);
      setCourtAvailability({
        totalCourts: 4,
        availableCourts: 4,
        courts: Array.from({ length: 4 }, (_, i) => ({
          id: `court-${i + 1}`,
          number: i + 1,
          isAvailable: true
        })),
        lastUpdated: new Date()
      });
    }
  }, [teams]); // This will run whenever teams prop changes

  // Automatically free courts when matches are completed
  useEffect(() => {
    const completedMatches = matches.filter(match => match.result);

    completedMatches.forEach(match => {
      const assignment = courtAssignments.find(a => a.matchId === match.id);
      if (assignment) {
        const court = courtAvailability.courts.find(c => c.number === assignment.courtNumber);
        // Only free if the court is currently busy with this match
        if (court && !court.isAvailable && court.currentMatch === match.id) {
          console.log(`Automatically freeing court ${assignment.courtNumber} for completed match ${match.id}`);
          markCourtAvailable(assignment.courtNumber, true);
        }
      }
    });
  }, [matches, courtAssignments, courtAvailability.courts]);

  // Sync court assignments with matches - remove assignments for completed matches
  useEffect(() => {
    const completedMatchIds = matches.filter(match => match.result).map(match => match.id);
    const activeAssignments = courtAssignments.filter(assignment =>
      !completedMatchIds.includes(assignment.matchId)
    );

    if (activeAssignments.length !== courtAssignments.length && onCourtAssignmentsUpdate) {
      console.log('Removing completed match assignments:', courtAssignments.length - activeAssignments.length);
      onCourtAssignmentsUpdate(activeAssignments);
    }
  }, [matches, courtAssignments, onCourtAssignmentsUpdate]);

  // Sync local court availability with global court assignments
  useEffect(() => {
    setCourtAvailability(prev => {
      // Create a new courts array based on court assignments
      const updatedCourts = prev.courts.map(court => {
        const assignment = courtAssignments.find(a => a.courtNumber === court.number);
        const isAssigned = !!assignment;
        const wasAvailable = court.isAvailable;

        // If court was assigned but assignment no longer exists, mark as available
        if (wasAvailable && isAssigned) {
          return { ...court, isAvailable: false, currentMatch: assignment.matchId };
        } else if (!wasAvailable && !isAssigned) {
          return { ...court, isAvailable: true, currentMatch: undefined };
        }

        return court;
      });

      // Count available courts
      const availableCount = updatedCourts.filter(court => court.isAvailable).length;

      return {
        ...prev,
        courts: updatedCourts,
        availableCourts: availableCount,
        lastUpdated: new Date()
      };
    });
  }, [courtAssignments]);

  // Calculate team standings
  const calculateTeamStandings = () => {
    const teamStats = new Map<string, { wins: number; losses: number; points: number; totalMatches: number }>();

    // Initialize all teams using captain names
    teams.forEach(team => {
      teamStats.set(team.captainName, {
        wins: 0,
        losses: 0,
        points: 0,
        totalMatches: 0
      });
    });

    // Calculate stats from matches
    matches.forEach(match => {
      if (match.result) {
        const team1Stats = teamStats.get(match.team1Captain);
        const team2Stats = teamStats.get(match.team2Captain);

        if (team1Stats && team2Stats) {
          team1Stats.totalMatches++;
          team2Stats.totalMatches++;

          if (match.result.winner === 'team1') {
            team1Stats.wins++;
            team1Stats.points += 2;
            team2Stats.losses++;
          } else {
            team2Stats.wins++;
            team2Stats.points += 2;
            team1Stats.losses++;
          }
        }
      }
    });

    return Array.from(teamStats.entries())
      .map(([captain, stats]) => ({
        captain,
        ...stats,
        winRate: stats.totalMatches > 0 ? (stats.wins / stats.totalMatches * 100).toFixed(1) : '0.0'
      }))
      .sort((a, b) => b.points - a.points);
  };

  // Detect user context from their message
  const detectUserContext = (message: string): UserContext => {
    const lowerMessage = message.toLowerCase();

    // Check if user identifies as organizer
    if (lowerMessage.includes('organizer') || lowerMessage.includes('organising') || lowerMessage.includes('manage') ||
        lowerMessage.includes('tournament organizer') || lowerMessage.includes('i am the organizer')) {
      return { userType: 'organizer', selectedTeam: null };
    }

    // Check if user identifies as team captain
    if (lowerMessage.includes('team captain') || lowerMessage.includes('captain') ||
        lowerMessage.includes('i am a captain') || lowerMessage.includes('i am captain')) {
      return { userType: 'team_captain', selectedTeam: null };
    }

    // Check if user identifies as teammate
    if (lowerMessage.includes('teammate') || lowerMessage.includes('player') ||
        lowerMessage.includes('i am a teammate') || lowerMessage.includes('i am teammate')) {
      return { userType: 'teammate', selectedTeam: null };
    }

    // Check if user mentions a team or captain name
    const captainNames = teams.map(team => team.captainName.toLowerCase());

    for (const captainName of captainNames) {
      if (lowerMessage.includes(captainName)) {
        const team = teams.find(t => t.captainName.toLowerCase() === captainName);
        return {
          userType: 'team_captain',
          selectedTeam: team?.captainName || null
        };
      }
    }

    return { userType: null, selectedTeam: null };
  };

  // Generate AI responses based on tournament data
  const generateAIResponse = (userMessage: string): string => {
    const standings = calculateTeamStandings();
    const totalMatches = matches.length;
    const completedMatches = matches.filter(m => m.result).length;
    const remainingMatches = totalMatches - completedMatches;

    const lowerMessage = userMessage.toLowerCase();

    // Detect user context from their message
    const detectedContext = detectUserContext(userMessage);
    if (detectedContext.userType || detectedContext.selectedTeam) {
      setUserContext(detectedContext);
      setUserIdentified(true);
    }

    // Personalized greeting based on user context
    let personalContext = "";
    if (userContext.userType === 'organizer') {
      personalContext = "🏆 **Tournament Organizer View:**\n";
    } else if (userContext.userType === 'team_captain' && userContext.selectedTeam) {
      const userTeamStanding = standings.find(team => team.captain === userContext.selectedTeam);
      if (userTeamStanding) {
        const rank = standings.findIndex(team => team.captain === userContext.selectedTeam) + 1;
        personalContext = `🎯 **Team ${userContext.selectedTeam} (Rank #${rank}):**\n`;
      }
    }

    // Determine which team to focus on for analysis
    let focusTeam = standings[0]; // Default to leader
    if (userContext.selectedTeam) {
      focusTeam = standings.find(team => team.captain === userContext.selectedTeam) || standings[0];
    }

    if (lowerMessage.includes('standings') || lowerMessage.includes('rankings')) {
      let response = `${personalContext}📊 **🏆 Current Tournament Standings:**\n\n`;
      standings.forEach((team, index) => {
        const medal = index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : "📍";
        const isUserTeam = userContext.selectedTeam === team.captain;
        const highlight = isUserTeam ? "**🎯 YOUR TEAM:** " : "";

        response += `${medal} ${highlight}**${team.captain}**\n`;
        response += `   💰 **Points:** ${team.points}\n`;
        response += `   ✅ **Record:** ${team.wins}W - ${team.losses}L\n`;
        response += `   📈 **Win Rate:** ${team.winRate}%\n\n`;
      });
      return response;
    }

    if (lowerMessage.includes('wins needed') || lowerMessage.includes('first place')) {
      const firstPlace = standings[0];
      const currentTeam = focusTeam;
      const pointsNeeded = Math.max(0, firstPlace.points - currentTeam.points);

      let response = `${personalContext}🎯 **🏆 Path to First Place Analysis:**\n\n`;
      response += `🥇 **Current Leader:** ${firstPlace.captain} (${firstPlace.points} points)\n`;
      if (userContext.selectedTeam && userContext.selectedTeam !== firstPlace.captain) {
        response += `🎯 **Your Position:** ${currentTeam.captain} (${currentTeam.points} points)\n\n`;
      } else {
        response += `\n`;
      }

      if (pointsNeeded === 0) {
        response += `🏆 **🎉 You're in FIRST PLACE!**\n`;
        response += `💪 **Strategy:** Focus on maintaining your lead in the remaining ${remainingMatches} matches.\n`;
        response += `🎯 **Key Focus:** Consistency and mental preparation\n`;
      } else {
        const winsNeeded = Math.ceil(pointsNeeded / 2);
        response += `📈 **Points Needed:** ${pointsNeeded} more points\n`;
        response += `🏆 **Wins Required:** ${winsNeeded} victories to reach first place\n\n`;
        response += `💡 **🚀 Winning Strategy:**\n`;
        response += `• 🏓 **Win Remaining Matches** - Every game counts!\n`;
        response += `• 🎯 **Play Smart** - Consistency over risky shots\n`;
        response += `• 👀 **Study Opponents** - Learn their patterns\n`;
        response += `• 💪 **Mental Game** - Stay focused and confident\n`;
      }
      return response;
    }

    if (lowerMessage.includes('lose') || lowerMessage.includes('if we lose')) {
      const currentTeam = userContext.selectedTeam ?
        standings.find(team => team.captain === userContext.selectedTeam) || standings[0] :
        standings[0];
      const userRank = standings.findIndex(team => team.captain === currentTeam.captain) + 1;
      const nextTeam = standings[userRank]; // Team right below user
      const pointsDifference = nextTeam ? currentTeam.points - nextTeam.points : currentTeam.points;

      let response = `${personalContext}⚠️ **📉 What if you lose your next match?**\n\n`;

      if (pointsDifference <= 2) {
        response += `🚨 **🚨 HIGH RISK ALERT! 🚨**\n`;
        response += `❌ **Danger:** You could drop to #${userRank + 1} if you lose!\n\n`;
        response += `**🛡️ Emergency Strategy:**\n`;
        response += `• 🎯 **Analyze Opponent** - Study their weaknesses quickly\n`;
        response += `• 🧠 **Mental Prep** - Visualize success scenarios\n`;
        response += `• ⏱️ **Strategic Timeouts** - Use them wisely\n`;
        response += `• 💪 **Fight Mode** - Give everything you've got!\n`;
      } else {
        response += `📈 **🛡️ Still in Control**\n`;
        response += `✅ **Safety Buffer:** ${pointsDifference} points ahead\n\n`;
        response += `**🔄 Recovery Strategy:**\n`;
        response += `• 📚 **Learn & Grow** - Analyze what went wrong\n`;
        response += `• 🎯 **Big Picture** - Focus on overall tournament\n`;
        response += `• 👥 **Team Morale** - Keep spirits high\n`;
        response += `• 💪 **Bounce Back** - Next match is a new opportunity!\n`;
      }
      return response;
    }

    if (lowerMessage.includes('win') || lowerMessage.includes('if we win')) {
      const currentTeam = userContext.selectedTeam ?
        standings.find(team => team.captain === userContext.selectedTeam) || standings[0] :
        standings[0];
      const currentRank = standings.findIndex(team => team.captain === currentTeam.captain) + 1;
      const projectedRank = Math.max(1, currentRank - 1); // Could move up one rank

      let response = `${personalContext}🎉 **🚀 What if you WIN your next match?**\n\n`;

      response += `**📈 Projected Impact:**\n`;
      response += `• 💰 **Points:** +2 points (Total: ${currentTeam.points + 2})\n`;
      response += `• 📊 **Win Rate:** Will improve to ${currentTeam.totalMatches > 0 ?
        (((currentTeam.wins + 1) / (currentTeam.totalMatches + 1)) * 100).toFixed(1) : '100.0'}%\n`;
      response += `• 🏆 **Position:** Could rise to #${projectedRank}\n\n`;

      response += `**🎯 Strategic Advantages:**\n`;
      response += `• ⚡ **Momentum Boost** - Carry winning energy forward\n`;
      response += `• 🧠 **Psychological Edge** - Intimidate competitors\n`;
      response += `• 💪 **Confidence Surge** - Believe in your abilities\n`;
      response += `• 🎪 **Pressure on Others** - Force rivals to respond\n\n`;

      response += `**🎯 Next Steps:**\n`;
      response += `• 🔍 **Stay Focused** - Don't get complacent\n`;
      response += `• 📋 **Strategic Planning** - Prepare for challenges ahead\n`;
      response += `• 🏗️ **Build Success** - Use this win as foundation\n`;
      response += `• 🎯 **Target Practice** - Keep improving your game\n`;

      return response;
    }

    if (lowerMessage.includes('strategy') || lowerMessage.includes('best strategy')) {
      let response = `${personalContext}🎯 **🎪 Championship Strategy Guide:**\n\n`;

      if (remainingMatches > 0) {
        response += `📊 **Tournament Status:** ${completedMatches}/${totalMatches} matches completed\n\n`;

        response += `**🎯 Recommended Strategies:**\n\n`;

        response += `🏓 **🎮 Court Strategy:**\n`;
        response += `• ⚡ **Pace Control** - Dictate the game's rhythm\n`;
        response += `• 🎯 **Target Weaknesses** - Exploit opponent vulnerabilities\n`;
        response += `• 🍳 **Kitchen Mastery** - Use non-volley zone effectively\n`;
        response += `• 📍 **Positioning** - Optimal court coverage\n\n`;

        response += `💪 **🧠 Mental Approach:**\n`;
        response += `• 🎯 **Point Focus** - One point at a time\n`;
        response += `• 💬 **Team Communication** - Positive, clear signals\n`;
        response += `• 📚 **Learning Mindset** - Grow from every game\n`;
        response += `• 🔥 **Competitive Fire** - Channel intensity positively\n\n`;

        response += `📊 **🎯 Match Planning:**\n`;
        response += `• 👀 **Opponent Analysis** - Study patterns and tendencies\n`;
        response += `• 🔄 **Style Adaptation** - Adjust to different play styles\n`;
        response += `• 🛡️ **Contingency Plans** - Backup strategies ready\n`;
        response += `• 📈 **Progressive Goals** - Set achievable objectives\n`;
      } else {
        response += `🏆 **🎉 Tournament Complete!**\n\n`;
        response += `**🏅 Post-Tournament Strategy:**\n`;
        response += `• 📹 **Review Footage** - Analyze performance for improvements\n`;
        response += `• 🎊 **Celebrate Success** - Acknowledge achievements\n`;
        response += `• 📅 **Future Planning** - Prepare for next tournaments\n`;
        response += `• 📈 **Skill Development** - Continue improving your game\n`;
      }
      return response;
    }

    if (lowerMessage.includes('rivals') || lowerMessage.includes('competition')) {
      const topTeams = standings.slice(0, 3);
      let response = `${personalContext}🏆 **🏅 Competition Analysis:**\n\n`;

      response += `**🎯 Your Biggest Rivals:**\n`;
      topTeams.forEach((team, index) => {
        const medal = index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : "";
        const isUserTeam = userContext.selectedTeam === team.captain;
        const highlight = isUserTeam ? " (You)" : "";
        response += `${medal} **${team.captain}${highlight}** - ${team.points} pts (${team.winRate}% win rate)\n`;
      });

      response += `\n**🔍 Key Competitive Insights:**\n`;
      if (topTeams.length > 1) {
        const pointGap = topTeams[0].points - topTeams[1].points;
        response += `• 📊 **Point Gap:** ${pointGap} points between 1st and 2nd\n`;
        response += `• 🎯 **Strategy:** Focus on maintaining consistency\n`;
        response += `• 👀 **Watch:** Potential comeback opportunities\n`;
        if (userContext.selectedTeam) {
          const userTeam = standings.find(team => team.captain === userContext.selectedTeam);
          if (userTeam && standings.indexOf(userTeam) > 0) {
            const pointsBehind = userTeam.points - topTeams[0].points;
            response += `• 📈 **Your Gap:** ${Math.abs(pointsBehind)} points ${pointsBehind < 0 ? 'behind' : 'ahead'} of leader\n`;
          }
        }
      }
      return response;
    }

    // Court-related queries
    if (lowerMessage.includes('court status') || lowerMessage.includes('courts available') || lowerMessage.includes('court availability')) {
      if (userContext.userType !== 'organizer') {
        return `${personalContext}🏓 **🏸 Court Status Information:**\n\nI can provide court status information, but detailed court management features are only available to tournament organizers.\n\n**📊 Current Court Information:**\n• 🏓 **Total Courts:** ${courtAvailability.totalCourts}\n• ✅ **Available Courts:** ${courtAvailability.availableCourts}\n• ⏳ **Busy Courts:** ${courtAvailability.totalCourts - courtAvailability.availableCourts}\n\n💡 **For full court management access, identify yourself as the tournament organizer!**\n\nOr ask me about:\n• Tournament standings\n• Your team's performance\n• Match strategies\n• Tournament schedule`;
      }

      let response = `${personalContext}🏓 **🏸 Court Status Overview:**\n\n`;

      response += `**📊 Current Court Information:**\n`;
      response += `• 🏓 **Total Courts:** ${courtAvailability.totalCourts}\n`;
      response += `• ✅ **Available Courts:** ${courtAvailability.availableCourts}\n`;
      response += `• ⏳ **Busy Courts:** ${courtAvailability.totalCourts - courtAvailability.availableCourts}\n`;
      response += `• 📅 **Last Updated:** ${courtAvailability.lastUpdated.toLocaleTimeString()}\n\n`;

      response += `**🏸 Court Details:**\n`;
      courtAvailability.courts.forEach(court => {
        const status = court.isAvailable ? "✅ Available" : "⏳ In Use";
        const matchInfo = court.currentMatch ?
          ` (${matches.find(m => m.id === court.currentMatch)?.team1Name} vs ${matches.find(m => m.id === court.currentMatch)?.team2Name})` : "";
        response += `• **Court ${court.number}:** ${status}${matchInfo}\n`;
      });

      response += `\n**💡 Tournament Insights:**\n`;
      const pendingMatches = matches.filter(m => !m.result).length;
      response += `• 📋 **Pending Matches:** ${pendingMatches}\n`;
      response += `• 🎯 **Matches per Available Court:** ${courtAvailability.availableCourts > 0 ? Math.ceil(pendingMatches / courtAvailability.availableCourts) : 'N/A'}\n`;

      return response;
    }

    if (lowerMessage.includes('next players') || lowerMessage.includes('who should play') || lowerMessage.includes('next matches') || lowerMessage.includes('send out next')) {
      if (userContext.userType !== 'organizer') {
        return `${personalContext}🎯 **🏓 Player Assignment Information:**\n\nPlayer assignment and court management features are designed for tournament organizers.\n\n**💡 Available for Your Role:**\n• Tournament standings and rankings\n• Team performance analysis\n• Strategic match planning\n• Tournament schedule information\n\n**🏓 For Court Management:**\nPlease identify yourself as the tournament organizer to access:\n• Real-time court status\n• Player assignment suggestions\n• Court availability management\n• Match scheduling tools\n\nTry asking about your team's performance or tournament standings instead!`;
      }

      const suggestions = generateCourtSuggestions();
      let response = `${personalContext}🎯 **🏓 Next Players to Send Out:**\n\n`;

      if (suggestions.length === 0) {
        response += `❌ **No matches available to schedule**\n\n`;
        response += `**Possible reasons:**\n`;
        response += `• 🏆 All matches have been completed\n`;
        response += `• 🚫 No courts are currently available\n`;
        response += `• 📅 Tournament schedule hasn't been generated yet\n`;
        response += `• 👥 No teams have been added yet\n\n`;
        response += `**💡 Actions:**\n`;
        response += `• Check court availability status\n`;
        response += `• Generate tournament matches if needed\n`;
        response += `• Add teams first if none exist\n`;
        response += `• Wait for current matches to complete\n`;
      } else {
        const hasRealMatches = matches.length > 0 && matches.some(m => !m.result);

        if (!hasRealMatches) {
          response += `**📝 Sample Match Suggestions** (Tournament not started yet):\n\n`;
          response += `💡 *These are example matchups based on your teams. Generate actual matches in the Tournament Schedule tab.*\n\n`;
        } else {
          response += `**📋 Recommended Match Assignments:**\n\n`;
        }

        suggestions.forEach((suggestion, index) => {
          if (suggestion) {
            response += `**🏓 Court ${suggestion.court.number}:**\n`;
            response += `• 🎮 **${suggestion.matchType}:**\n`;
            response += `• 👥 **${suggestion.players}**\n`;

            // All suggestions are now real matches with team captains
            if ('team1Captain' in suggestion) {
              // Real match
              response += `• 👨‍💼 **Teams:** ${suggestion.team1Captain} vs ${suggestion.team2Captain}\n\n`;
            }
          }
        });

        response += `**⚡ Quick Actions:**\n`;
        response += `• Tell me "Mark court X as busy" to update court status\n`;
        response += `• Tell me "Mark court X as available" to free up a court\n`;
        response += `• Ask "Update courts: X total, Y available" to change court setup\n`;
        if (!hasRealMatches) {
          response += `• Go to "Tournament Schedule" tab to generate real matches\n`;
        }
      }

      return response;
    }

    if (lowerMessage.includes('court setup') || lowerMessage.includes('set up courts') || lowerMessage.includes('configure courts')) {
      let response = `${personalContext}⚙️ **🏓 Court Setup Guide:**\n\n`;

      response += `**🎯 How to Configure Court Availability:**\n\n`;
      response += `**1️⃣ Tell me your court setup:**\n`;
      response += `• Say: "We have 6 courts total, 4 are available"\n`;
      response += `• Say: "Update courts: 8 total, 3 available"\n`;
      response += `• Say: "Set up 5 courts, 2 free"\n\n`;

      response += `**2️⃣ Update court status during tournament:**\n`;
      response += `• Say: "Mark court 2 as busy" (when a match starts)\n`;
      response += `• Say: "Mark court 3 as available" (when a match ends)\n`;
      response += `• Say: "Court 1 is now free"\n\n`;

      response += `**3️⃣ Get recommendations:**\n`;
      response += `• Ask: "Who should play next?"\n`;
      response += `• Ask: "What's the court status?"\n`;
      response += `• Ask: "Next players for available courts"\n\n`;

      response += `**📊 Current Setup:**\n`;
      response += `• 🏓 Total Courts: ${courtAvailability.totalCourts}\n`;
      response += `• ✅ Available: ${courtAvailability.availableCourts}\n`;
      response += `• ⏳ Busy: ${courtAvailability.totalCourts - courtAvailability.availableCourts}\n`;

      return response;
    }

    // Handle court update commands
    if (lowerMessage.includes('update courts') || lowerMessage.includes('set up') || lowerMessage.includes('courts:') ||
        (lowerMessage.includes('courts') && lowerMessage.includes('available'))) {
      const totalMatch = lowerMessage.match(/(\d+)\s*(?:courts?\s*)?(?:total|available)/gi);
      const availableMatch = lowerMessage.match(/(\d+)\s*(?:available|free)/gi);

      if (totalMatch || availableMatch) {
        const totalCourts = totalMatch ? parseInt(totalMatch[0].match(/\d+/)?.[0] || '4') : courtAvailability.totalCourts;
        const availableCourts = availableMatch ? parseInt(availableMatch[0].match(/\d+/)?.[0] || '4') : courtAvailability.availableCourts;

        updateCourtAvailability(totalCourts, Math.min(availableCourts, totalCourts));

        let response = `✅ **🏓 Court Configuration Updated!**\n\n`;
        response += `**📊 New Court Setup:**\n`;
        response += `• 🏓 Total Courts: ${totalCourts}\n`;
        response += `• ✅ Available Courts: ${Math.min(availableCourts, totalCourts)}\n`;
        response += `• ⏳ Busy Courts: ${Math.max(0, totalCourts - Math.min(availableCourts, totalCourts))}\n\n`;
        response += `**🎯 Ready for action!**\n`;
        response += `• Ask "Who should play next?" to get player suggestions\n`;
        response += `• Say "Mark court X as busy" when matches start\n`;

        return response;
      }
    }

    // Handle court status updates
    if ((lowerMessage.includes('mark court') || lowerMessage.includes('court')) &&
        (lowerMessage.includes('busy') || lowerMessage.includes('available') || lowerMessage.includes('free'))) {
      const courtMatch = lowerMessage.match(/court\s*(\d+)/i);
      const courtNumber = courtMatch ? parseInt(courtMatch[1]) : null;

      if (courtNumber && courtNumber <= courtAvailability.totalCourts) {
        if (lowerMessage.includes('busy') || lowerMessage.includes('in use')) {
          const court = courtAvailability.courts.find(c => c.number === courtNumber);
          if (court && court.isAvailable) {
            markCourtBusy(courtNumber);
            return `✅ **Court ${courtNumber} marked as busy**\n\n🎯 Ready to assign the next match to this court!`;
          } else {
            return `⚠️ **Court ${courtNumber} is already busy or doesn't exist**`;
          }
        } else if (lowerMessage.includes('available') || lowerMessage.includes('free')) {
          const court = courtAvailability.courts.find(c => c.number === courtNumber);
          if (court && !court.isAvailable) {
            markCourtAvailable(courtNumber);
            return `✅ **Court ${courtNumber} marked as available**\n\n🎯 Ready for the next match!`;
          } else {
            return `⚠️ **Court ${courtNumber} is already available or doesn't exist**`;
          }
        }
      } else {
        return `⚠️ **Invalid court number.** Please specify a court between 1 and ${courtAvailability.totalCourts}.`;
      }
    }

    // Handle role identification responses
    if (!userIdentified && !detectedContext.userType && !detectedContext.selectedTeam) {
      return `🤔 **I didn't catch your role clearly.**\n\nPlease tell me:\n• "I am the tournament organizer" for court management features\n• "I am a team captain" for strategic analysis\n• "I am a teammate" for basic tournament info\n• Or just tell me your team name (e.g., "I'm John from Team A")\n\nThis helps me provide you with the most relevant features!`;
    }

    // Welcome response for new users based on their role
    if (userIdentified && detectedContext.userType) {
      if (detectedContext.userType === 'organizer') {
        return `🎯 **Welcome, Tournament Organizer!**\n\nI've unlocked court management features for you:\n\n🏓 **Your Tools:**\n• Court status monitoring and management\n• Player assignment suggestions\n• Real-time tournament oversight\n• Match scheduling assistance\n\n💡 **Try asking:**\n• "What's the court status?"\n• "Who should play next?"\n• "Mark court 2 as busy"\n\nHow can I help you manage the tournament today?`;
      } else if (detectedContext.userType === 'team_captain') {
        return `👥 **Welcome, Team Captain!**\n\nI'm here to help you strategize and analyze:\n\n🎯 **Your Tools:**\n• Tournament standings and rankings\n• Strategic match analysis\n• Performance predictions\n• Opponent analysis\n\n💡 **Try asking:**\n• "What are the current standings?"\n• "What's our best strategy?"\n• "Who are our biggest rivals?"\n\nHow can I help your team succeed today?`;
      } else if (detectedContext.userType === 'teammate') {
        return `🤝 **Welcome, Teammate!**\n\nI can help you stay informed about the tournament:\n\n📊 **Your Tools:**\n• Tournament schedules and updates\n• Basic standings information\n• Match results\n\n💡 **Try asking:**\n• "What's the tournament schedule?"\n• "Who won their last match?"\n• "When is my next game?"\n\nWhat would you like to know about the tournament?`;
      }
    }

    // Default response for unrecognized queries
    return `${personalContext}🤔 **💭 I see you're asking about "${userMessage}".**\n\n` +
           `Here's a quick overview of the tournament:\n\n` +
           `📊 **🏆 Tournament Status:**\n` +
           `• 🎮 **Total Matches:** ${totalMatches}\n` +
           `• ✅ **Completed:** ${completedMatches}\n` +
           `• ⏳ **Remaining:** ${remainingMatches}\n\n` +
           `🥇 **Current Leader:** ${standings[0]?.captain || 'No matches completed yet'}\n\n` +
           `💡 **🎯 Popular Questions:**\n` +
           `• 📊 "What are the current standings?"\n` +
           `• 🏆 "How many wins do we need for first place?"\n` +
           `• 🎯 "What's the best strategy for our remaining games?"\n` +
           `• ⚠️ "What if we lose our next match?"\n` +
           `• 🎉 "What if we win our next match?"\n\n` +
           `What specific aspect of the tournament would you like to explore?`;
  };

  const handleSendMessage = async (messageText: string = inputMessage) => {
    if (!messageText.trim()) return;

    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      content: messageText,
      isUser: true,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    // Simulate AI thinking time
    setTimeout(() => {
      const aiResponse: ChatMessage = {
        id: (Date.now() + 1).toString(),
        content: generateAIResponse(messageText),
        isUser: false,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiResponse]);
      setIsTyping(false);
    }, 1500);
  };

  const handleQuickQuestion = (question: QuickQuestion) => {
    setInputMessage(question.text);
    handleSendMessage(question.text);
  };

  const formatMessage = (content: string) => {
    return content.split('\n').map((line, index) => {
      if (line.startsWith('**') && line.endsWith('**')) {
        return <strong key={index}>{line.slice(2, -2)}</strong>;
      }
      if (line.startsWith('• ')) {
        return <li key={index} style={{ marginLeft: '20px' }}>{line.slice(2)}</li>;
      }
      if (line.trim() === '') {
        return <br key={index} />;
      }
      return <span key={index}>{line}</span>;
    });
  };

  return (
    <div className="ai-chat">
      <div className="ai-chat-header">
        <h2>🤖 Pickleball Tournament AI Assistant</h2>
        <p>Your intelligent companion for tournament management and analysis</p>
      </div>

      <div className="ai-chat-container">
        {/* Chat Messages - More Prominent */}
        <div className="chat-messages-section">
          <div className="chat-messages">
            {messages.length === 0 ? (
              <div className="no-messages">
                <p>💬 Start a conversation with the AI Assistant!</p>
              </div>
            ) : (
              messages.map(message => (
                <div
                  key={message.id}
                  className={`message ${message.isUser ? 'user-message' : 'ai-message'}`}
                >
                <div className="message-avatar">
                  {message.isUser ? '👤' : '🤖'}
                </div>
                <div className="message-content">
                  <div className="message-text">
                    {formatMessage(message.content)}
                  </div>
                  <div className="message-time">
                    {message.timestamp.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </div>
                </div>
              </div>
            ))
            )}

            {isTyping && (
              <div className="message ai-message">
                <div className="message-avatar">🤖</div>
                <div className="message-content">
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input - Right after messages */}
          <div className="chat-input-section">
            <div className="chat-input-container">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="Type your message here..."
                className="chat-input"
                disabled={isTyping}
              />
              <button
                onClick={() => handleSendMessage()}
                className="send-button"
                disabled={!inputMessage.trim() || isTyping}
              >
                <span className="send-icon">🚀</span>
                <span className="send-text">Send</span>
              </button>
            </div>
          </div>
        </div>

        {/* Court Freed Notification */}
        {courtFreedNotification && (
          <div className="court-freed-notification">
            <span>🎾 {courtFreedNotification}</span>
          </div>
        )}

        {/* Court Status Display - Only for Tournament Organizers */}
        {userIdentified && userContext.userType === 'organizer' && (
          <div className="court-status-display">
            <h4>🏓 Court Management Dashboard</h4>
            <div className="court-status-summary">
              <div className="court-stat">
                <span className="stat-label">Total Courts:</span>
                <span className="stat-value">{courtAvailability.totalCourts}</span>
              </div>
              <div className="court-stat">
                <span className="stat-label">Available:</span>
                <span className="stat-value available">{courtAvailability.availableCourts}</span>
              </div>
              <div className="court-stat">
                <span className="stat-label">Busy:</span>
                <span className="stat-value busy">{courtAvailability.totalCourts - courtAvailability.availableCourts}</span>
              </div>
            </div>

            <div className="court-management-header">
              <div className="court-management-actions">
                <button
                  onClick={addCourt}
                  className="court-manage-btn add-court"
                  title="Add new court"
                >
                  ➕ Add Court
                </button>
              </div>
              <div className="court-last-updated">
                Last updated: {courtAvailability.lastUpdated.toLocaleTimeString()}
              </div>
            </div>

            <div className="court-grid">
              {courtAvailability.courts.map(court => (
                <div
                  key={court.id}
                  className={`court-item ${court.isAvailable ? 'available' : 'busy'}`}
                >
                  <div className="court-header">
                    <div className="court-number">Court {court.number}</div>
                    <div className="court-controls">
                      <button
                        onClick={() => toggleCourtStatus(court.number)}
                        className={`court-toggle-btn ${court.isAvailable ? 'make-busy' : 'make-available'}`}
                        title={court.isAvailable ? 'Mark as busy' : 'Mark as available'}
                      >
                        {court.isAvailable ? '⏳' : '✅'}
                      </button>
                      {courtAvailability.totalCourts > 1 && (
                        <button
                          onClick={() => removeCourt(court.number)}
                          className="court-remove-btn"
                          title="Remove court"
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="court-status">
                    {court.isAvailable ? '✅ Available' : '⏳ Busy'}
                  </div>
                                  {!court.isAvailable && court.currentMatch && (
                  <div className="court-match">
                    {(() => {
                      const match = matches.find(m => m.id === court.currentMatch);
                      const assignment = getCourtForMatch(court.currentMatch || '');
                      return match ? (
                        <div>
                          <div>{`${match.team1Name} vs ${match.team2Name}`}</div>
                          {assignment && (
                            <div className="court-assignment-info">
                              {assignment.timeSlot && `⏰ ${assignment.timeSlot}`}
                            </div>
                          )}
                          {!match.result && (
                            <button
                              className="enter-result-btn"
                              onClick={() => openResultEntryModal(match)}
                              title="Enter match result"
                            >
                              📝 Enter Result
                            </button>
                          )}
                          {match.result && (
                            <div className="match-result-display">
                              ✅ Result: {match.result.team1Score} - {match.result.team2Score}
                            </div>
                          )}
                        </div>
                      ) : 'Match in progress';
                    })()}
                  </div>
                )}
                </div>
              ))}
            </div>

                      <div className="court-quick-actions">
            <button
              onClick={openCourtSuggestionsModal}
              className="court-action-btn"
              disabled={courtAvailability.availableCourts === 0 || matches.filter(m => !m.result).length === 0}
            >
              🎯 Get Next Players
            </button>
              <button
                onClick={openCourtStatusModal}
                className="court-action-btn"
              >
                📊 Detailed Status
              </button>
            </div>
          </div>
        )}

        {/* User Role Indicator */}
        {userIdentified && (
          <div className="user-role-indicator">
            <div className={`role-badge ${userContext.userType}`}>
              {userContext.userType === 'organizer' && '🎯 Tournament Organizer'}
              {userContext.userType === 'team_captain' && '👥 Team Captain'}
              {userContext.userType === 'teammate' && '🤝 Teammate'}
              {userContext.selectedTeam && ` - ${userContext.selectedTeam}`}
            </div>
          </div>
        )}

        {/* Quick Questions - Conditional based on user role */}
        <div className="quick-questions">
          <h4>💡 Quick Questions</h4>
          <div className="quick-questions-grid">
            {quickQuestions
              .filter(question => {
                // Show all questions for organizers
                if (userContext.userType === 'organizer') return true;
                // Hide court-related questions for non-organizers
                if (question.category === 'courts') return false;
                // Show other questions
                return true;
              })
              .map(question => (
                <button
                  key={question.id}
                  onClick={() => handleQuickQuestion(question)}
                  className={`quick-question-btn ${question.category}`}
                  disabled={isTyping}
                >
                  <span className="question-icon">
                    {question.category === 'standings' ? '📊' :
                     question.category === 'strategy' ? '🎯' :
                     question.category === 'courts' ? '🏓' : '🔮'}
                  </span>
                  <span className="question-text">{question.text}</span>
                </button>
              ))}
          </div>
        </div>
      </div>

      {/* Court Suggestions Modal */}
      {showCourtSuggestionsModal && (
        <div className="modal-overlay" onClick={closeModals}>
          <div className="modal-content court-suggestions-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🎯 Next Players to Send Out</h3>
              <button className="modal-close-btn" onClick={closeModals}>✕</button>
            </div>

            <div className="modal-body">
              {currentSuggestions.length === 0 ? (
                <div className="no-suggestions">
                  <p>❌ No pending matches available to schedule</p>
                  <p>Please generate tournament matches first in the "Tournament Schedule" tab.</p>
                  <p>Once matches are generated, they will appear here for court assignment.</p>
                </div>
              ) : (
                <div className="suggestions-grid">
                  {currentSuggestions.map((suggestion, index) => (
                    <div key={index} className="suggestion-card">
                      <div className="suggestion-header">
                        <h4>🏓 Court {suggestion.court.number}</h4>
                        <div className="match-type">
                          {suggestion.matchType === 'Sample Match' ? '📝 Sample' : '🎮 Real Match'}
                        </div>
                      </div>

                      <div className="suggestion-details">
                        <div className="players-info">
                          <strong>👥 Players:</strong>
                          <p>{suggestion.players}</p>
                        </div>

                        <div className="teams-info">
                          <strong>👨‍💼 Teams:</strong>
                          <p>{suggestion.team1Captain} vs {suggestion.team2Captain}</p>
                        </div>
                      </div>

                      <div className="suggestion-actions">
                        <button
                          className="accept-btn"
                          onClick={() => acceptCourtAssignment(suggestion.court.number, suggestion.match?.id)}
                        >
                          ✅ Accept & Start Match
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Court Status Modal */}
      {showCourtStatusModal && (
        <div className="modal-overlay" onClick={closeModals}>
          <div className="modal-content court-status-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📊 Court Status Overview</h3>
              <button className="modal-close-btn" onClick={closeModals}>✕</button>
            </div>

            <div className="modal-body">
              <div className="court-status-summary-large">
                <div className="status-stat total">
                  <span className="stat-number">{courtAvailability.totalCourts}</span>
                  <span className="stat-label">Total Courts</span>
                </div>
                <div className="status-stat available">
                  <span className="stat-number">{courtAvailability.availableCourts}</span>
                  <span className="stat-label">Available</span>
                </div>
                <div className="status-stat busy">
                  <span className="stat-number">{courtAvailability.totalCourts - courtAvailability.availableCourts}</span>
                  <span className="stat-label">Busy</span>
                </div>
              </div>

              <div className="court-status-details">
                <h4>🏸 Court Details</h4>
                <div className="court-status-grid">
                  {courtAvailability.courts.map(court => (
                    <div key={court.id} className={`court-status-item ${court.isAvailable ? 'available' : 'busy'}`}>
                      <div className="court-status-header">
                        <span className="court-number">Court {court.number}</span>
                        <span className="court-status-badge">
                          {court.isAvailable ? '✅ Available' : '⏳ Busy'}
                        </span>
                      </div>
                      {!court.isAvailable && court.currentMatch && (
                        <div className="court-current-match">
                          {(() => {
                            const match = matches.find(m => m.id === court.currentMatch);
                            return match ? `${match.team1Name} vs ${match.team2Name}` : 'Match in progress';
                          })()}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Result Entry Modal */}
      {showResultEntryModal && selectedMatchForResult && (
        <div className="modal-overlay" onClick={closeModals}>
          <div className="modal-content result-entry-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📝 Enter Match Result</h3>
              <button className="modal-close-btn" onClick={closeModals}>✕</button>
            </div>

            <div className="modal-body">
              <div className="match-info">
                <h4>🏓 {selectedMatchForResult.team1Name} vs {selectedMatchForResult.team2Name}</h4>
                <p className="match-type">{selectedMatchForResult.type === 'mens_doubles' ? 'Men\'s Doubles' : 'Mixed Doubles'}</p>
              </div>

              <div className="result-entry-form">
                <div className="score-inputs">
                  <div className="score-input-group">
                    <label>{selectedMatchForResult.team1Name}</label>
                    <input
                      type="number"
                      value={resultTeam1Score}
                      onChange={(e) => setResultTeam1Score(e.target.value)}
                      placeholder="Score"
                      min="0"
                      className="score-input"
                    />
                  </div>

                  <div className="vs-divider">-</div>

                  <div className="score-input-group">
                    <label>{selectedMatchForResult.team2Name}</label>
                    <input
                      type="number"
                      value={resultTeam2Score}
                      onChange={(e) => setResultTeam2Score(e.target.value)}
                      placeholder="Score"
                      min="0"
                      className="score-input"
                    />
                  </div>
                </div>

                <div className="result-actions">
                  <button
                    className="submit-result-btn"
                    onClick={submitMatchResult}
                    disabled={!resultTeam1Score.trim() || !resultTeam2Score.trim()}
                  >
                    ✅ Submit Result
                  </button>
                  <button
                    className="cancel-result-btn"
                    onClick={closeModals}
                  >
                    ❌ Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIChat;
