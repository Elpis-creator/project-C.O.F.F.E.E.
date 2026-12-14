import {withStack} from './stack.mjs'

await withStack(async () => {
  await import('../BE-02/BE-02-Tests.mjs')
  await import('../BE-03/auth.mjs')
  await import('../BE-03/services.mjs')
})
