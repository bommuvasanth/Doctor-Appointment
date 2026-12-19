import { DataTypes } from 'sequelize';

export default function definePrescription(sequelize) {
  return sequelize.define(
    'Prescription',
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: DataTypes.UUIDV4,
      },
      appointmentId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'appointments',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      instructions: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      medications: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
        validate: {
          isArray(value) {
            if (!Array.isArray(value)) {
              throw new Error('Prescription medications must be a JSON array.');
            }
          },
        },
      },
      issuedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: 'prescriptions',
      underscored: true,
      timestamps: true,
      indexes: [
        {
          unique: true,
          fields: ['appointmentId'],
          name: 'prescriptions_appointment_id_unique_idx',
        },
      ],
    },
  );
}
