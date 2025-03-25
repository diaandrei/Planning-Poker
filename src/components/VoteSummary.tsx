import React from 'react';

interface User {
  name: string;
  vote: string | null;
}

interface VoteSummaryProps {
  users: User[];
  onSaveEstimate: (estimate: string) => void;
}

const VoteSummary: React.FC<VoteSummaryProps> = ({ users, onSaveEstimate }) => {
  const validVotes = users
    .filter(user => user.vote !== null && user.vote !== '?')
    .map(user => ({
      name: user.name,
      value: user.vote === '½' ? 0.5 : parseFloat(user.vote as string)
    }))
    .filter(vote => !isNaN(vote.value));
  
  const calculateStats = () => {
    if (validVotes.length === 0) return { average: 'N/A', min: 'N/A', max: 'N/A' };
    
    const values = validVotes.map(v => v.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const sum = values.reduce((acc, val) => acc + val, 0);
    const average = (sum / values.length).toFixed(1);
    
    return { average, min, max };
  };
  
  const stats = calculateStats();

  const voteCounts = validVotes.reduce((acc: Record<string, number>, { value }) => {
    const key = value.toString();
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  
  const getConsensus = () => {
    if (Object.keys(voteCounts).length === 0) return 'N/A';
    
    let maxCount = 0;
    let consensus = 'N/A';
    
    Object.entries(voteCounts).forEach(([value, count]) => {
      if (count > maxCount) {
        maxCount = count;
        consensus = value;
      }
    });
    
    const isStrong = maxCount > validVotes.length / 2;
    return { value: consensus, isStrong };
  };
  
  const consensus = getConsensus();
  
  const suggestedEstimate = consensus.isStrong ? 
    consensus.value : 
    stats.average !== 'N/A' ? stats.average : 'N/A';
  
  const standardValues = ['1', '2', '3', '5', '8', '13', '20', '40'];
  
  const getClosestStandardValue = (value: string) => {
    if (value === 'N/A') return 'N/A';
    
    const numValue = parseFloat(value);
    return standardValues.reduce((prev, curr) => {
      return Math.abs(parseFloat(curr) - numValue) < Math.abs(parseFloat(prev) - numValue) ? curr : prev;
    });
  };
  
  const closestStandard = getClosestStandardValue(suggestedEstimate.toString());
  
  return (
    <div className="bg-white rounded-lg shadow-md p-6 mt-6">
      <h3 className="text-xl font-bold mb-4">Vote Summary</h3>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 p-4 rounded">
          <div className="text-sm text-gray-600">Average</div>
          <div className="text-2xl font-bold text-blue-700">{stats.average}</div>
        </div>
        
        <div className="bg-blue-50 p-4 rounded">
          <div className="text-sm text-gray-600">Consensus</div>
          <div className="text-2xl font-bold text-blue-700">
            {consensus.value !== 'N/A' ? consensus.value : 'None'}
          </div>
        </div>
        
        <div className="bg-blue-50 p-4 rounded">
          <div className="text-sm text-gray-600">Min</div>
          <div className="text-2xl font-bold text-blue-700">{stats.min}</div>
        </div>
        
        <div className="bg-blue-50 p-4 rounded">
          <div className="text-sm text-gray-600">Max</div>
          <div className="text-2xl font-bold text-blue-700">{stats.max}</div>
        </div>
      </div>
      
      <div className="border-t pt-4">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-medium text-gray-700">Suggested estimate:</span>
          <div className="flex gap-2">
            {standardValues.map(value => (
              <button
                key={value}
                onClick={() => onSaveEstimate(value)}
                className={`
                  w-10 h-10 rounded flex items-center justify-center font-bold 
                  ${value === closestStandard 
                    ? 'bg-green-600 text-white' 
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}
                `}
              >
                {value}
              </button>
            ))}
          </div>
          <button
            onClick={() => onSaveEstimate(closestStandard)}
            className="ml-auto px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
          >
            Save Estimate
          </button>
        </div>
      </div>
      
      <div className="mt-6">
        <h4 className="font-medium mb-2">Vote Distribution</h4>
        <div className="bg-gray-50 p-4 rounded">
          {Object.keys(voteCounts).length > 0 ? (
            <div className="flex flex-wrap gap-4">
              {Object.entries(voteCounts).map(([value, count]) => (
                <div key={value} className="text-center">
                  <div className="text-lg font-bold">{value}</div>
                  <div className="text-sm text-gray-600">{count} vote{count !== 1 ? 's' : ''}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-gray-500">No valid votes available</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VoteSummary;