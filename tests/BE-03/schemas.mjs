import {loginSchema, registerSchema} from '../../Frontend/src/utils/ValidationSchemas.ts'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
const password=randomUUID()
const form={name:'BE03',lastName:'Test',email:'be03@example.invalid',password,confirmPassword:password}
for(const [name,schema] of [['login',loginSchema],['register',registerSchema]]){
  assert.ok(schema.safeParse(form).success)
  assert.ok(!schema.safeParse({...form,password:''}).success)
  console.log(name,'Zod positive and negative PASS')
}
