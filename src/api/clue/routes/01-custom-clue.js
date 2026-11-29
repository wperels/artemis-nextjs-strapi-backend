'use strict';

/**
 * Custom clue routes. The "01-" prefix makes Strapi load this before the core router.
 */

module.exports = {
  routes: [
    {
      method: 'POST',
      path: '/clues/:documentId/check',
      handler: 'api::clue.clue.checkAnswer',
      config: {
        policies: [],
      },
    },
  ],
};
