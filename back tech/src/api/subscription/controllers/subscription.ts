/**
 * subscription controller
 */

import { factories } from '@strapi/strapi';

const SUBSCRIPTION_UID = 'api::subscription.subscription';
const SUBSCRIPTION_CLIENT_UID = 'api::subscription-client.subscription-client';
const NUMERIC_ID_RE = /^\d+$/;

async function resolveSubscriptionNumericId(strapi: any, routeKey: string): Promise<number | null> {
  const normalized = routeKey.trim();
  if (!normalized) {
    return null;
  }

  const whereCandidates = NUMERIC_ID_RE.test(normalized)
    ? [{ id: Number(normalized) }, { documentId: normalized }]
    : [{ documentId: normalized }];

  for (const where of whereCandidates) {
    const entity = await strapi.db.query(SUBSCRIPTION_UID).findOne({
      where,
      select: ['id'],
    });
    const numericId = Number(entity?.id);
    if (Number.isFinite(numericId)) {
      return numericId;
    }
  }

  return null;
}

async function removeLinkedRatingEntries(strapi: any, subscriptionId: number): Promise<void> {
  const rows = await strapi.db.connection('subscription_clients_subscription_lnk')
    .where('subscription_id', subscriptionId)
    .select('subscription_client_id');

  const ratingIds = [...new Set(
    rows
      .map((row: { subscription_client_id?: number | string }) => Number(row.subscription_client_id))
      .filter((value: number) => Number.isFinite(value)),
  )];

  for (const ratingId of ratingIds) {
    await strapi.entityService.delete(SUBSCRIPTION_CLIENT_UID, ratingId);
  }
}

async function removeOrphanRatingEntries(strapi: any): Promise<void> {
  const rows = await strapi.db.connection('subscription_clients as sc')
    .leftJoin('subscription_clients_subscription_lnk as lns', 'lns.subscription_client_id', 'sc.id')
    .whereNull('lns.subscription_id')
    .select('sc.id');

  const orphanIds = [...new Set(
    rows
      .map((row: { id?: number | string }) => Number(row.id))
      .filter((value: number) => Number.isFinite(value)),
  )];

  for (const orphanId of orphanIds) {
    await strapi.entityService.delete(SUBSCRIPTION_CLIENT_UID, orphanId);
  }
}

export default factories.createCoreController(SUBSCRIPTION_UID, ({ strapi }) => ({
  async delete(ctx) {
    const routeKey = String(ctx.params?.id || ctx.params?.documentId || '').trim();
    const subscriptionNumericId = await resolveSubscriptionNumericId(strapi, routeKey);
    if (subscriptionNumericId) {
      await removeLinkedRatingEntries(strapi, subscriptionNumericId);
    }

    const response = await super.delete(ctx);
    await removeOrphanRatingEntries(strapi);
    return response;
  },
}));
