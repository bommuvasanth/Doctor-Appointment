import { DataTypes } from 'sequelize';

export default function defineAppointmentReminder(sequelize) {
  return sequelize.define(
    'AppointmentReminder',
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
      reminderType: {
        type: DataTypes.STRING(40),
        allowNull: false,
      },
      scheduledAt: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      deliveredAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      cancelledAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: 'appointment_reminders',
      underscored: true,
      timestamps: true,
      indexes: [
        {
          unique: true,
          fields: ['appointmentId', 'userId', 'reminderType', 'scheduledAt'],
          name: 'appointment_reminders_schedule_unique_idx',
        },
        {
          fields: ['scheduledAt'],
          where: {
            deliveredAt: null,
            cancelledAt: null,
          },
          name: 'appointment_reminders_pending_due_at_idx',
        },
      ],
    },
  );
}
