import { MikroORM } from '@mikro-orm/sqlite';
import { Entity, PrimaryKey, Property, ReflectMetadataProvider } from '@mikro-orm/decorators/legacy';

@Entity({ tableName: 'item' })
class Item {
  @PrimaryKey()
  id!: number;

  @Property({ default: 2 })
  qty!: number;

  @Property({ generated: cols => `(${cols.qty} * 2) virtual` })
  total!: number;
}

@Entity({ tableName: 'item' })
class ItemWithNewDefault {
  @PrimaryKey()
  id!: number;

  @Property({ default: 50 })
  qty!: number;

  @Property({ generated: cols => `(${cols.qty} * 2) virtual` })
  total!: number;
}

let orm: MikroORM;

beforeAll(async () => {
  orm = await MikroORM.init({
    metadataProvider: ReflectMetadataProvider,
    entities: [Item],
    dbName: ':memory:',
  });
  await orm.schema.create();
});

afterAll(() => orm.close(true));

test('table rebuild keeps generated columns out of the insert column list', async () => {
  orm.em.create(Item, { id: 1, qty: 7 });
  await orm.em.flush();
  orm.em.clear();

  orm.discoverEntity(ItemWithNewDefault, Item);
  const diff = await orm.schema.getUpdateSchemaSQL({ wrap: false });
  expect(diff).toContain('__temp_alter');

  await orm.schema.execute(diff);

  const rows = await orm.em.getConnection().execute('select * from `item` order by `id`');
  expect(rows).toEqual([{ id: 1, qty: 7, total: 14 }]);
  expect(await orm.schema.getUpdateSchemaSQL()).toBe('');
});
