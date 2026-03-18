/**
 * subscription-client controller
 */

import { factories } from '@strapi/strapi';

const UID = 'api::subscription-client.subscription-client';
const CLIENT_UID = 'api::client.client';
const SUBSCRIPTION_UID = 'api::subscription.subscription';
const NUMERIC_ID_RE = /^\d+$/;

type RelationRef = { key: 'id' | 'documentId'; value: string | number };

function toRelationRef(input: unknown): RelationRef | null {
  if (typeof input === 'number' && Number.isFinite(input)) {
    return { key: 'id', value: input };
  }
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) {
      return null;
    }
    if (NUMERIC_ID_RE.test(trimmed)) {
      return { key: 'id', value: Number(trimmed) };
    }
    return { key: 'documentId', value: trimmed };
  }
  if (!input || typeof input !== 'object') {
    return null;
  }

  const source = input as Record<string, unknown>;
  if (source.id !== undefined) {
    return toRelationRef(source.id);
  }
  if (source.documentId !== undefined) {
    return toRelationRef(source.documentId);
  }
  if (Array.isArray(source.connect) && source.connect.length) {
    return toRelationRef(source.connect[0]);
  }
  return null;
}

async function resolveEntityNumericId(strapi: any, uid: string, relation: RelationRef): Promise<number | null> {
  const entity = await strapi.db.query(uid).findOne({
    where: { [relation.key]: relation.value },
    select: ['id'],
  });
  const numericId = Number(entity?.id);
  if (!Number.isFinite(numericId)) {
    return null;
  }
  return numericId;
}

async function findExactEntryId(strapi: any, clientId: number, subscriptionId: number): Promise<number | null> {
  const row = await strapi.db.connection('subscription_clients as sc')
    .innerJoin('subscription_clients_client_lnk as lnc', 'lnc.subscription_client_id', 'sc.id')
    .innerJoin('subscription_clients_subscription_lnk as lns', 'lns.subscription_client_id', 'sc.id')
    .where('lnc.client_id', clientId)
    .andWhere('lns.subscription_id', subscriptionId)
    .orderBy('sc.id', 'asc')
    .select('sc.id')
    .first();

  const numericId = Number(row?.id);
  if (!Number.isFinite(numericId)) {
    return null;
  }
  return numericId;
}

async function findOrphanBySubscriptionId(strapi: any, subscriptionId: number): Promise<number | null> {
  const row = await strapi.db.connection('subscription_clients as sc')
    .innerJoin('subscription_clients_subscription_lnk as lns', 'lns.subscription_client_id', 'sc.id')
    .leftJoin('subscription_clients_client_lnk as lnc', 'lnc.subscription_client_id', 'sc.id')
    .where('lns.subscription_id', subscriptionId)
    .whereNull('lnc.client_id')
    .orderBy('sc.id', 'asc')
    .select('sc.id')
    .first();

  const numericId = Number(row?.id);
  if (!Number.isFinite(numericId)) {
    return null;
  }
  return numericId;
}

export default factories.createCoreController(UID, ({ strapi }) => ({
  async create(ctx) {
    const requestBody = (ctx.request.body || {}) as { data?: Record<string, unknown> };
    const data = requestBody.data || {};
    const clientRef = toRelationRef(data.client);
    const subscriptionRef = toRelationRef(data.subscription);

    if (!clientRef || !subscriptionRef) {
      return super.create(ctx);
    }

    const [clientId, subscriptionId] = await Promise.all([
      resolveEntityNumericId(strapi, CLIENT_UID, clientRef),
      resolveEntityNumericId(strapi, SUBSCRIPTION_UID, subscriptionRef),
    ]);

    if (!clientId || !subscriptionId) {
      return super.create(ctx);
    }

    const updatePayload: Record<string, unknown> = {};
    if (data.rating !== undefined) {
      updatePayload.rating = data.rating;
    }

    const exactEntryId = await findExactEntryId(strapi, clientId, subscriptionId);
    if (exactEntryId) {
      if (!Object.keys(updatePayload).length) {
        const entity = await strapi.entityService.findOne(UID, exactEntryId, { populate: ['client', 'subscription'] });
        return this.transformResponse(entity);
      }

      const updated = await strapi.entityService.update(UID, exactEntryId, { data: updatePayload });
      return this.transformResponse(updated);
    }

    const orphanEntryId = await findOrphanBySubscriptionId(strapi, subscriptionId);
    if (orphanEntryId) {
      const patchedPayload: Record<string, unknown> = {
        client: clientId,
        subscription: subscriptionId,
        ...updatePayload,
      };
      const patched = await strapi.entityService.update(UID, orphanEntryId, { data: patchedPayload });
      return this.transformResponse(patched);
    }

    return super.create(ctx);
  },
}));
