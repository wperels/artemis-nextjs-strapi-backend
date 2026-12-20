'use strict';

const { ApplicationError } = require('@strapi/utils').errors;

const CLUE = 'api::clue.clue';
const HUNT = 'api::hunt.hunt';

async function huntIdFrom(strapi, hunt) {
  if (!hunt) return null;
  if (typeof hunt === 'string') return hunt;
  if (hunt.documentId) return hunt.documentId;

  const first = (hunt.connect || hunt.set || [])[0];
  if (!first) return null;
  if (typeof first === 'string') return first;
  if (first.documentId) return first.documentId;

  if (first.id != null) {
    const row = await strapi.db.query(HUNT).findOne({
      where: { id: first.id },
      select: ['documentId'],
    });
    return row?.documentId || null;
  }
  return null;
}

module.exports = (strapi) => async (context, next) => {
  const { uid, action, params } = context;

  if (uid === CLUE && (action === 'create' || action === 'update')) {
    const data = params.data || {};

    let existing = null;
    if (action === 'update') {
      existing = await strapi.documents(CLUE).findOne({
        documentId: params.documentId,
        populate: { hunt: { fields: ['documentId'] } },
      });
    }

    const huntId =
      (await huntIdFrom(strapi, data.hunt)) ?? existing?.hunt?.documentId ?? null;
    const seq = data.sequenceNumber ?? existing?.sequenceNumber;

    if (huntId && seq != null) {
      const clash = await strapi.documents(CLUE).findMany({
        filters: {
          hunt: { documentId: huntId },
          sequenceNumber: seq,
          ...(action === 'update' ? { documentId: { $ne: params.documentId } } : {}),
        },
        fields: ['documentId'],
        limit: 1,
      });

      if (clash.length) {
        throw new ApplicationError(`sequenceNumber ${seq} is already used in this hunt.`);
      }
    }
  }

  if (uid === HUNT && action === 'delete') {
    const clues = await strapi.documents(CLUE).findMany({
      filters: { hunt: { documentId: params.documentId } },
      fields: ['documentId'],
      limit: 1000,
    });

    const result = await next();

    for (const c of clues) {
      await strapi.documents(CLUE).delete({ documentId: c.documentId });
    }
    return result;
  }

  return next();
};