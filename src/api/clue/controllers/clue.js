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
      fields: ['answer'],
    });

    if (!clue) {
      return ctx.notFound('Clue not found.');
    }

    ctx.body = { data: { correct: normalize(guess) === normalize(clue.answer) } };
  },
}));
