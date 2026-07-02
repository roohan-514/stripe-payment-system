const express = require('express');
const { body, validationResult } = require('express-validator');
const stripe = require('../config/stripe');
const Payment = require('../models/Payment');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.post(
  '/create-payment-intent',
  authenticate,
  [
    body('amount').isInt({ min: 50 }).withMessage('Amount must be at least 50 cents'),
    body('currency').optional().isString().withMessage('Currency must be a string'),
    body('description').optional().isString().withMessage('Description must be a string'),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg });
      }

      const { amount, currency = 'usd', description } = req.body;

      const paymentIntent = await stripe.paymentIntents.create({
        amount,
        currency,
        description: description || `Payment by ${req.user.email}`,
        customer: req.user.stripeCustomerId,
        metadata: { userId: req.user._id.toString() },
      });

      const payment = await Payment.create({
        user: req.user._id,
        stripePaymentIntentId: paymentIntent.id,
        amount,
        currency,
        status: paymentIntent.status,
        description: description || `Payment by ${req.user.email}`,
        metadata: { userId: req.user._id.toString() },
      });

      res.status(201).json({
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        payment,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post('/confirm', authenticate, async (req, res, next) => {
  try {
    const { paymentIntentId } = req.body;
    if (!paymentIntentId) {
      return res.status(400).json({ error: 'paymentIntentId is required.' });
    }

    const paymentIntent = await stripe.paymentIntents.confirm(paymentIntentId);
    const payment = await Payment.findOneAndUpdate(
      { stripePaymentIntentId: paymentIntentId },
      { status: paymentIntent.status },
      { new: true }
    );

    res.json({ paymentIntent, payment });
  } catch (error) {
    next(error);
  }
});

router.get('/history', authenticate, async (req, res, next) => {
  try {
    const payments = await Payment.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ payments });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const payment = await Payment.findOne({ _id: req.params.id, user: req.user._id });
    if (!payment) {
      return res.status(404).json({ error: 'Payment not found.' });
    }
    res.json({ payment });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
