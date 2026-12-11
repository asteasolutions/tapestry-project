import { Resources } from 'tapestry-shared/src/data-transfer/resources/index.js'
import { prisma } from '../db.js'
import { RESTResourceImpl } from './base-resource.js'

export const usernameAvailability: RESTResourceImpl<Resources['usernameAvailability'], never> = {
  accessPolicy: {
    canRead: () => Promise.resolve(true),
  },

  handlers: {
    read: async ({ pathParams: { id: username } }) => {
      const user = await prisma.user.findUnique({ where: { username }, select: { id: true } })
      return { username, available: !user }
    },
  },
}
