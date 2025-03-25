import React from 'react';

interface Vote {
  userName: string;
  value: string;
}

interface VotingResultsProps {
  votes: Vote[];
  showResults: boolean;
  resetVotes: () => void;
}

const VotingResults: React.FC<VotingResultsProps> = ({ 
  votes, 
  showResults,
  resetVotes
}) => {
  if (votes.length === 0) {
    return (
      <div className="mt-6 text-center text-gray-500">
        No votes yet
      </div>
    );
  }

  const numericVotes = votes
    .filter(vote => vote.value !== '?' && !isNaN(Number(vote.value)))
    .map(vote => Number(vote.value));
  
  const average = numericVotes.length > 0
    ? (numericVotes.reduce((sum, value) => sum + value, 0) / numericVotes.length).toFixed(1)
    : 'N/A';

  return (
    <div className="mt-6 bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold">Voting Results</h3>
        <div>
          <span className="mr-4">Average: <strong>{average}</strong></span>
          <button 
            onClick={resetVotes}
            className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
          >
            Reset Votes
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {votes.map((vote, index) => (
          <div key={index} className="border rounded-lg p-4 flex items-center justify-between">
            <div className="font-semibold">{vote.userName}</div>
            <div className="text-2xl font-bold">
              {showResults ? vote.value : '?'}
            </div>
          </div>
        ))}
      </div>

      {!showResults && votes.length > 0 && (
        <div className="mt-4 text-center">
          <div className="text-gray-600 mb-2">All team members have voted</div>
          <button 
            className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
            onClick={() => window.location.reload()}
          >
            Reveal Cards
          </button>
        </div>
      )}
    </div>
  );
};

export default VotingResults; 