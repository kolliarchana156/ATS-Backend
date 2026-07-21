const express = require('express');
const prisma = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { emailQueue } = require('../queue');

const router = express.Router();

// The strict workflow rules mapping current stages to allowed next stages
const VALID_TRANSITIONS = {
  "Applied": ["Screening", "Rejected"],
  "Screening": ["Interview", "Rejected"],
  "Interview": ["Offer", "Rejected"],
  "Offer": ["Hired", "Rejected"],
  "Hired": [], // Terminal state
  "Rejected": [] // Terminal state
};

// POST /api/jobs/:jobId/applications (Candidates Apply)
router.post('/jobs/:jobId/applications', authenticate, requireRole(['candidate']), async (req, res) => {
  try {
    const { jobId } = req.params;
    const candidateId = req.user.id;

    const job = await prisma.job.findUnique({ 
        where: { id: jobId },
        include: { creator: true } 
    });
    
    if (!job || job.status !== 'open') {
      return res.status(400).json({ error: 'Job is not available' });
    }

    // 1. Transaction: Create application + initial history log
    const application = await prisma.$transaction(async (tx) => {
      const app = await tx.application.create({
        data: { job_id: jobId, candidate_id: candidateId, stage: 'Applied' }
      });

      await tx.applicationHistory.create({
        data: {
          application_id: app.id,
          previous_stage: null,
          new_stage: 'Applied',
          changed_by: candidateId
        }
      });
      return app;
    });

    // 2. Enqueue async emails to the Redis Worker (does not block the API response!)
    const candidate = await prisma.user.findUnique({ where: { id: candidateId } });
    
    await emailQueue.add('send_application_received_email', { 
        to: candidate.email, 
        subject: `Application Received: ${job.title}` 
    });
    
    await emailQueue.add('send_new_applicant_email', { 
        to: job.creator.email, 
        subject: `New Applicant for ${job.title}` 
    });

    res.status(201).json(application);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/applications/:id/stage (Recruiters Update State)
router.put('/applications/:id/stage', authenticate, requireRole(['recruiter', 'hiring_manager']), async (req, res) => {
  try {
    const { id } = req.params;
    const { stage: new_stage } = req.body;

    const application = await prisma.application.findUnique({ 
        where: { id },
        include: { job: true, candidate: true }
    });

    if (!application) return res.status(404).json({ error: 'Application not found' });

    // Tenant Check: Ensure recruiter belongs to the job's company
    if (application.job.company_id !== req.user.company_id) {
        return res.status(403).json({ error: 'Forbidden: Cannot manage applications for another company' });
    }

    const current_stage = application.stage;

    // 1. STATE MACHINE ENFORCEMENT
    const allowedNextStages = VALID_TRANSITIONS[current_stage] || [];
    if (!allowedNextStages.includes(new_stage)) {
        return res.status(400).json({ 
            error: `Bad Request: Invalid state transition from ${current_stage} to ${new_stage}` 
        });
    }

    // 2. Transaction: Update stage + insert history log
    const updatedApp = await prisma.$transaction(async (tx) => {
      const app = await tx.application.update({
        where: { id },
        data: { stage: new_stage }
      });

      await tx.applicationHistory.create({
        data: {
          application_id: app.id,
          previous_stage: current_stage,
          new_stage,
          changed_by: req.user.id
        }
      });
      return app;
    });

    // 3. Enqueue async notification to the candidate
    await emailQueue.add('send_stage_update_email', { 
        to: application.candidate.email, 
        subject: `Update on your application for ${application.job.title}`,
        body: `Your application stage has been updated to: ${new_stage}`
    });

    res.status(200).json(updatedApp);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;