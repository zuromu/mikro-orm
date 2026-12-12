import { EntitySchema, MikroORM } from '@mikro-orm/sqlite';
import { ReflectMetadataProvider } from '@mikro-orm/decorators/legacy';

const Item0 = new EntitySchema({
  name: 'Item',
  tableName: 'items',
  properties: {
    id: { type: 'integer', primary: true, autoincrement: false },
    qty: { type: 'integer', default: 1 },
  },
});

const Item1 = new EntitySchema({
  name: 'Item',
  tableName: 'items',
  properties: {
    id: { type: 'integer', primary: true, autoincrement: false },
    qty: { type: 'integer', default: 50 },
    tier: { type: 'integer', nullable: true, default: 3 },
    level: { type: 'integer', default: 3 },
  },
});

test('GH #8909', async () => {
  const orm = await MikroORM.init({
    metadataProvider: ReflectMetadataProvider,
    entities: [Item0],
    dbName: ':memory:',
  });

  await orm.schema.create();
  await orm.em.getConnection().execute('insert into items (id, qty) values (1, 10)');

  orm.discoverEntity(Item1, Item0);
  const diff = await orm.schema.getUpdateSchemaMigrationSQL({ wrap: false });
  await orm.schema.execute(diff.up);

  const rows = await orm.em.getConnection().execute('select id, qty, tier, level from items');
  expect(rows).toEqual([{ id: 1, qty: 10, tier: 3, level: 3 }]);

  await orm.close(true);
});
