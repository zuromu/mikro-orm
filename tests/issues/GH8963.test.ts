import { MikroORM, defineEntity, p } from '@mikro-orm/sqlite';

const BSchema = defineEntity({
  name: 'B8963',
  properties: {
    id: p.integer().primary(),
    title: p.string().nullable(),
    c: () => p.oneToOne(C).mappedBy('b').nullable(),
  },
});
class B extends BSchema.class {}
BSchema.setClass(B);

const CSchema = defineEntity({
  name: 'C8963',
  properties: {
    id: p.integer().primary(),
    b: () => p.oneToOne(B).owner().nullable(),
  },
});
class C extends CSchema.class {}
CSchema.setClass(C);

const ASchema = defineEntity({
  name: 'A8963',
  properties: {
    id: p.integer().primary(),
    b: () => p.manyToOne(B).nullable(),
  },
});
class A extends ASchema.class {}
ASchema.setClass(A);

let orm: MikroORM;

beforeAll(async () => {
  orm = await MikroORM.init({ entities: [A, B, C], dbName: ':memory:' });
  await orm.schema.create();
});

afterAll(() => orm.close(true));

async function seed(withC: boolean) {
  await orm.schema.clear();
  const em = orm.em.fork();
  const b = em.create(B, { id: 1, title: 'x' });
  em.create(A, { id: 1, b });
  if (withC) {
    em.create(C, { id: 1, b });
  }
  await em.flush();
}

test.each(['select-in', 'joined', 'balanced'] as const)(
  'joined to-one auto-joins inverse 1:1 (null when unowned, %s)',
  async strategy => {
    await seed(false);
    const em = orm.em.fork();
    const a = await em.findOneOrFail(A, 1, { populate: ['b'], strategy });
    expect(a.b!.c).toBeNull();
  },
);

test.each(['select-in', 'joined', 'balanced'] as const)(
  'joined to-one auto-joins inverse 1:1 (owner loaded, %s)',
  async strategy => {
    await seed(true);
    const em = orm.em.fork();
    const a = await em.findOneOrFail(A, 1, { populate: ['b'], strategy });
    expect(a.b!.c).toBeDefined();
    expect(a.b!.c).not.toBeNull();
    expect(a.b!.c!.id).toBe(1);
  },
);
