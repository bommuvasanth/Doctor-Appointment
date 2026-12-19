import { DataTypes } from 'sequelize';

const APPROVAL_STATUSES = ['pending', 'approved', 'rejected'];

export default function defineDoctorProfile(sequelize) {
  return sequelize.define(
    'DoctorProfile',
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: DataTypes.UUIDV4,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      specialty: {
        type: DataTypes.STRING(120),
        allowNull: false,
        validate: {
          notEmpty: true,
          len: [2, 120],
        },
      },
      qualification: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      experience: {
        type: DataTypes.INTEGER,
        allowNull: true,
        validate: {
          min: 0,
          max: 100,
        },
      },
      biography: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      profileImageUrl: {
        type: DataTypes.STRING(1024),
        allowNull: true,
      },
      consultationFee: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
        validate: {
          min: 0,
        },
      },
      adminCommissionRate: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
        defaultValue: 0,
        validate: {
          min: 0,
          max: 100,
        },
      },
      approvalStatus: {
        type: DataTypes.ENUM(...APPROVAL_STATUSES),
        allowNull: false,
        defaultValue: 'pending',
        validate: {
          isIn: [APPROVAL_STATUSES],
        },
      },
      rejectionReason: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: 'doctor_profiles',
      underscored: true,
      timestamps: true,
      indexes: [
        {
          unique: true,
          fields: ['userId'],
          name: 'doctor_profiles_user_id_unique_idx',
        },
        {
          fields: ['specialty'],
          name: 'doctor_profiles_specialty_idx',
        },
      ],
    },
  );
}
