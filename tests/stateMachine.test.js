// Extracting the transition logic for unit testing
const VALID_TRANSITIONS = {
  "Applied": ["Screening", "Rejected"],
  "Screening": ["Interview", "Rejected"],
  "Interview": ["Offer", "Rejected"],
  "Offer": ["Hired", "Rejected"],
  "Hired": [], 
  "Rejected": [] 
};

function isValidTransition(current_stage, new_stage) {
  const allowedNextStages = VALID_TRANSITIONS[current_stage] || [];
  return allowedNextStages.includes(new_stage);
}

describe('State Machine Workflow Verification', () => {
  it('should allow a valid transition: Applied -> Screening', () => {
    expect(isValidTransition('Applied', 'Screening')).toBe(true);
  });

  it('should block an invalid transition: Applied -> Hired (Skipping steps)', () => {
    expect(isValidTransition('Applied', 'Hired')).toBe(false);
  });

  it('should allow transitioning to Rejected from any active state', () => {
    expect(isValidTransition('Interview', 'Rejected')).toBe(true);
  });

  it('should block transitions out of a terminal state (Hired)', () => {
    expect(isValidTransition('Hired', 'Screening')).toBe(false);
  });
});