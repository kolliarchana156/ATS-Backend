const express = require('express');
const prisma = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/jobs (List all open jobs)
router.get('/', authenticate, async (req, res) => {
  try {
    const jobs = await prisma.job.findMany({ where: { status: 'open' } });
    res.status(200).json(jobs);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/jobs/:id (Read a specific job)
router.get('/:id', authenticate, async (req, res) => {
  try {
    const job = await prisma.job.findUnique({ where: { id: req.params.id } });
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.status(200).json(job);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/jobs (Create a job - Recruiters only)
router.post('/', authenticate, requireRole(['recruiter']), async (req, res) => {
  try {
    const { title, description } = req.body;
    
    // Safety check: Ensure the recruiter actually belongs to a company
    if (!req.user.company_id) {
      return res.status(403).json({ error: 'Forbidden: Recruiter has no assigned company' });
    }

    const job = await prisma.job.create({
      data: {
        title,
        description,
        company_id: req.user.company_id,
        created_by: req.user.id
      }
    });
    res.status(201).json(job);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/jobs/:id (Update a job - Recruiters only)
router.put('/:id', authenticate, requireRole(['recruiter']), async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, status } = req.body;

    const job = await prisma.job.findUnique({ where: { id } });
    if (!job) return res.status(404).json({ error: 'Job not found' });

    // Tenant Enforcement: Recruiter can only edit jobs for their own company
    if (job.company_id !== req.user.company_id) {
      return res.status(403).json({ error: 'Forbidden: Cannot edit jobs for another company' });
    }

    const updatedJob = await prisma.job.update({
      where: { id },
      data: { title, description, status }
    });
    res.status(200).json(updatedJob);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/jobs/:id (Delete a job - Recruiters only)
router.delete('/:id', authenticate, requireRole(['recruiter']), async (req, res) => {
  try {
    const { id } = req.params;

    const job = await prisma.job.findUnique({ where: { id } });
    if (!job) return res.status(404).json({ error: 'Job not found' });

    if (job.company_id !== req.user.company_id) {
      return res.status(403).json({ error: 'Forbidden: Cannot delete jobs for another company' });
    }

    await prisma.job.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;