'use strict';

/**
 * clue controller
 * Adds checkAnswer so the private "answer" field never leaves the server.
 */

const { createCoreController } = require('@strapi/strapi').factories;

const normalize = (value) =>
  String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

module.exports = createCoreController('api::clue.clue', ({ strapi }) => ({
  async checkAnswer(ctx) {
    const { documentId } = ctx.params;
    const body = ctx.request.body ?? {};
    const guess = body.data?.answer ?? body.answer;

    if (!guess) {
      return ctx.badRequest('Send { "data": { "answer": "..." } }.');
    }

    const clue = await strapi.documents('api::clue.clue').findOne({
      documentId,
      fields: ['answer', 'acceptedAnswers'],
    });

    if (!clue) {
      return ctx.notFound('Clue not found.');
    }

    const accepted = [
      ...(Array.isArray(clue.acceptedAnswers) ? clue.acceptedAnswers : []),
      clue.answer,
    ].filter(Boolean).map(normalize);

    ctx.body = { data: { correct: accepted.includes(normalize(guess)) } };
      },
}));
