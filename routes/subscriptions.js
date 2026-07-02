const express = require('express');
const { body, validationResult } = require('express-validator');
const stripe = require('../config/stripe');
const Subscription = require('../models/Subscription');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.post(
  '/create',
  authenticate,
  [
    body('priceId').isString().withMessage('Stripe Price ID is required'),
    body('paymentMethodId').optional().isString(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg });
      }

      const { priceId, paymentMethodId } = req.body;

      const subscription = await stripe.subscriptions.create({
        customer: req.user.stripeCustomerId,
        items: [{ price: priceId }],
        payment_behavior: 'default_incomplete',
        payment_settings: { save_default_payment_method: 'on_subscription' },
        expand: ['latest_invoice.payment_intent'],
        metadata: { userId: req.user._id.toString() },
        ...(paymentMethodId && { default_payment_method: paymentMethodId }),
      });

      const sub = await Subscription.create({
        user: req.user._id,
        stripeSubscriptionId: subscription.id,
        stripePriceId: priceId,
        stripeCustomerId: req.user.stripeCustomerId,
        status: subscription.status,
        plan: priceId,
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
      });

      const invoice = subscription.latest_invoice;
      const clientSecret = invoice?.payment_intent?.client_secret;

      res.status(201).json({
        subscription: sub,
        clientSecret,
        stripeSubscriptionId: subscription.id,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get('/status', authenticate, async (req, res, next) => {
  try {
    const subscriptions = await Subscription.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ subscriptions });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const subscription = await Subscription.findOne({ _id: req.params.id, user: req.user._id });
    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found.' });
    }
    res.json({ subscription });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/cancel', authenticate, async (req, res, next) => {
  try {
    const subscription = await Subscription.findOne({ _id: req.params.id, user: req.user._id });
    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found.' });
    }

    const canceledSubscription = await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      cancel_at_period_end: true,
    });

    subscription.cancelAtPeriodEnd = true;
    subscription.status = canceledSubscription.status;
    await subscription.save();

    res.json({ subscription });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/upgrade', authenticate, async (req, res, next) => {
  try {
    const { newPriceId } = req.body;
    if (!newPriceId) {
      return res.status(400).json({ error: 'newPriceId is required.' });
    }

    const subscription = await Subscription.findOne({ _id: req.params.id, user: req.user._id });
    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found.' });
    }

    const updatedStripeSubscription = await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      items: [{ id: (await stripe.subscriptions.retrieve(subscription.stripeSubscriptionId)).items.data[0].id, price: newPriceId }],
      proration_behavior: 'create_prorations',
    });

    subscription.stripePriceId = newPriceId;
    subscription.plan = newPriceId;
    subscription.status = updatedStripeSubscription.status;
    subscription.currentPeriodStart = new Date(updatedStripeSubscription.current_period_start * 1000);
    subscription.currentPeriodEnd = new Date(updatedStripeSubscription.current_period_end * 1000);
    await subscription.save();

    res.json({ subscription });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/reactivate', authenticate, async (req, res, next) => {
  try {
    const subscription = await Subscription.findOne({ _id: req.params.id, user: req.user._id });
    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found.' });
    }

    const updatedStripeSubscription = await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      cancel_at_period_end: false,
    });

    subscription.cancelAtPeriodEnd = false;
    subscription.status = updatedStripeSubscription.status;
    await subscription.save();

    res.json({ subscription });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
