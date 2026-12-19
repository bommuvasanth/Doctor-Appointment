import { DataTypes, QueryTypes } from 'sequelize';

const TRANSACTION_OPTION_INDEX = {
  addColumn: 3,
  addConstraint: 1,
  addIndex: 2,
  bulkDelete: 2,
  bulkInsert: 2,
  changeColumn: 3,
  createTable: 2,
  dropTable: 1,
  removeColumn: 2,
  removeConstraint: 2,
  removeIndex: 2,
  renameColumn: 3,
  renameTable: 2,
};

export function withTransaction(queryInterface, transaction) {
  return new Proxy(queryInterface, {
    get(target, property) {
      if (property === 'sequelize') {
        return {
          query: (sql, options = {}) => target.sequelize.query(sql, { ...options, transaction }),
        };
      }

      const method = Reflect.get(target, property, target);
      if (typeof method !== 'function') return method;
      if (!Object.prototype.hasOwnProperty.call(TRANSACTION_OPTION_INDEX, property)) {
        return method.bind(target);
      }

      return (...args) => {
        const optionsIndex = TRANSACTION_OPTION_INDEX[property];
        args[optionsIndex] = { ...(args[optionsIndex] || {}), transaction };
        return method.apply(target, args);
      };
    },
  });
}

export async function ensureTrackingTable(queryInterface, tableName) {
  const [result] = await queryInterface.sequelize.query(
    'SELECT to_regclass(:tableName) AS table_name',
    {
      replacements: { tableName: `"${tableName}"` },
      type: QueryTypes.SELECT,
    },
  );
  if (result.table_name) return;

  await queryInterface.createTable(tableName, {
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
      primaryKey: true,
    },
  });
}

export async function getAppliedNames(sequelize, tableName) {
  const rows = await sequelize.query(`SELECT name FROM "${tableName}" ORDER BY name`, {
    type: QueryTypes.SELECT,
  });
  return new Set(rows.map((row) => row.name));
}
