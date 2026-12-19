import { DataTypes } from 'sequelize';

const USER_ROLES = ['patient', 'doctor', 'admin'];

export default function defineUser(sequelize) {
  return sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: DataTypes.UUIDV4,
      },
      fullName: {
        type: DataTypes.STRING(160),
        allowNull: false,
        validate: {
          notEmpty: true,
          len: [2, 160],
        },
      },
      email: {
        type: DataTypes.STRING(254),
        allowNull: false,
        validate: {
          isEmail: true,
          len: [3, 254],
        },
      },
      passwordHash: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
          notEmpty: true,
        },
      },
      role: {
        type: DataTypes.ENUM(...USER_ROLES),
        allowNull: false,
        defaultValue: 'patient',
        validate: {
          isIn: [USER_ROLES],
        },
      },
      phone: {
        type: DataTypes.STRING(32),
        allowNull: true,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      tableName: 'users',
      underscored: true,
      timestamps: true,
      indexes: [
        {
          unique: true,
          fields: ['email'],
          name: 'users_email_unique_idx',
        },
        {
          fields: ['role'],
          name: 'users_role_idx',
        },
      ],
      hooks: {
        beforeValidate(user) {
          if (typeof user.fullName === 'string') {
            user.fullName = user.fullName.trim();
          }
          if (typeof user.email === 'string') {
            user.email = user.email.trim().toLowerCase();
          }
        },
      },
    },
  );
}
