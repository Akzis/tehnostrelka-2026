/**
 * client controller
 */

import bcrypt from 'bcryptjs';
import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::client.client', ({ strapi }) => ({
  async login(ctx) {
    const body = ctx.request.body as { email?: string; password?: string } | undefined;
    const email = body?.email?.trim().toLowerCase();
    const password = body?.password;

    if (!email || !password) {
      return ctx.badRequest('Email and password are required.');
    }

    const client = await strapi.db.query('api::client.client').findOne({
      where: { email },
      select: ['id', 'name', 'email', 'password'],
    });

    if (!client || !client.password) {
      return ctx.unauthorized('Invalid email or password.');
    }

    const passwordMatches = await bcrypt.compare(password, client.password);
    if (!passwordMatches) {
      return ctx.unauthorized('Invalid email or password.');
    }

    ctx.body = {
      data: {
        id: client.id,
        name: client.name,
        email: client.email,
      },
    };
  },
}));
