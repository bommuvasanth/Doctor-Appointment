import { DataTypes, Op } from 'sequelize';
import { timeToSeconds } from '../utils/time.js';

const APPOINTMENT_STATUSES = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
  'rejected',
  'no_show',
];
const ACTIVE_APPOINTMENT_STATUSES = ['pending', 'confirmed'];

export default function defineAppointment(sequelize) {
  return sequelize.define(
    'Appointment',
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: DataTypes.UUIDV4,
      },
      patientId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      doctorProfileId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'doctor_profiles',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      availabilitySlotId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'availability_slots',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      scheduledDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      startTime: {
        type: DataTypes.TIME,
        allowNull: false,
        validate: {
          isValidTime(value) {
            if (timeToSeconds(value) === null) {
              throw new Error('Appointment start time must be a valid time of day.');
            }
          },
        },
      },
      endTime: {
        type: DataTypes.TIME,
        allowNull: false,
        validate: {
          isValidTime(value) {
            if (timeToSeconds(value) === null) {
              throw new Error('Appointment end time must be a valid time of day.');
            }
          },
        },
      },
      consultationFeeSnapshot: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        validate: {
          min: 0,
        },
      },
      adminCommissionRateSnapshot: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
        validate: {
          min: 0,
          max: 100,
        },
      },
      status: {
        type: DataTypes.ENUM(...APPOINTMENT_STATUSES),
        allowNull: false,
        defaultValue: 'pending',
        validate: {
          isIn: [APPOINTMENT_STATUSES],
        },
      },
      patientNotes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: 'appointments',
      underscored: true,
      timestamps: true,
      indexes: [
        {
          fields: ['patientId', 'createdAt'],
          name: 'appointments_patient_created_at_idx',
        },
        {
          fields: ['doctorProfileId', 'scheduledDate'],
          name: 'appointments_doctor_date_idx',
        },
        {
          unique: true,
          fields: ['availabilitySlotId'],
          where: {
            status: {
              [Op.in]: ACTIVE_APPOINTMENT_STATUSES,
            },
          },
          name: 'appointments_one_active_booking_per_slot_idx',
        },
      ],
      validate: {
        endIsAfterStart() {
          const start = timeToSeconds(this.startTime);
          const end = timeToSeconds(this.endTime);

          if (start !== null && end !== null && end <= start) {
            throw new Error('Appointment end time must be later than start time.');
          }
        },
      },
    },
  );
}
