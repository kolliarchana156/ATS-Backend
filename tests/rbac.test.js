const { requireRole } = require('../src/middleware/auth');

describe('RBAC Middleware Validation', () => {
  it('should allow access if user has the correct role', () => {
    const middleware = requireRole(['recruiter']);
    const req = { user: { role: 'recruiter' } };
    const res = {};
    const next = jest.fn(); // Mock the next() function

    middleware(req, res, next);
    
    // Expect the middleware to pass control to the next function
    expect(next).toHaveBeenCalled();
  });

  it('should return 403 Forbidden if user lacks the correct role', () => {
    const middleware = requireRole(['recruiter']);
    const req = { user: { role: 'candidate' } }; // Candidate trying to access recruiter route
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    const next = jest.fn();

    middleware(req, res, next);
    
    // Expect the request to be blocked
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ error: 'Forbidden: Insufficient permissions' });
  });
});