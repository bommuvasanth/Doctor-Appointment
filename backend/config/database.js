const BASE_OPTIONS = {
  dialect: 'postgres',
  logging: false,
  define: {
    underscored: true,
    timestamps: true,
  },
};

function getValue(env, ...keys) {
  for (const key of keys) {
    if (env[key] !== undefined && String(env[key]).trim() !== '') {
      return String(env[key]).trim();
    }
  }
  return undefined;
}

export function getDatabaseConfig(env = process.env) {
  const connectionUrl = getValue(env, 'DATABASE_URL');
  const config = { ...BASE_OPTIONS };

  if (connectionUrl) {
    config.url = connectionUrl;
  } else {
    const values = {
      host: getValue(env, 'DB_HOST', 'PGHOST'),
      port: getValue(env, 'DB_PORT', 'PGPORT') || '5432',
      database: getValue(env, 'DB_NAME', 'PGDATABASE'),
      username: getValue(env, 'DB_USER', 'PGUSER'),
      password: env.DB_PASSWORD ?? env.PGPASSWORD,
    };
    const missing = ['host', 'database', 'username']
      .filter((key) => !values[key])
      .map((key) => ({
        host: 'DB_HOST',
        database: 'DB_NAME',
        username: 'DB_USER',
      })[key]);
    if (missing.length) {
      throw new Error(`Missing PostgreSQL configuration: ${missing.join(', ')} or DATABASE_URL`);
    }

    const port = Number(values.port);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('DB_PORT must be an integer between 1 and 65535');
    }

    Object.assign(config, {
      host: values.host,
      port,
      database: values.database,
      username: values.username,
      password: values.password,
    });
  }

  if (env.DB_SSL === 'true') {
    config.dialectOptions = {
      ssl: {
        require: true,
        rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
      },
    };
  }

  return config;
}

export default getDatabaseConfig;
