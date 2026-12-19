import { DataTypes } from 'sequelize';
import { timeToSeconds } from '../utils/time.js';

const SLOT_STATUSES = ['available', 'blocked', 'cancelled'];

export default function defineAvailabilitySlot(sequelize) {
  return sequelize.define(
    'AvailabilitySlot',
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: DataTypes.UUIDV4,
      },
      doctorProfileId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'doctor_profiles',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      slotDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      startTime: {
        type: DataTypes.TIME,
        allowNull: false,
        validate: {
          isValidTime(value) {
            if (timeToSeconds(value) === null) {
              throw new Error('Start time must be a valid time of day.');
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
              throw new Error('End time must be a valid time of day.');
            }
          },
        },
      },
      status: {
        type: DataTypes.ENUM(...SLOT_STATUSES),
        allowNull: false,
        defaultValue: 'available',
        validate: {
          isIn: [SLOT_STATUSES],
        },
      },
    },
    {
      tableName: 'availability_slots',
      underscored: true,
      timestamps: true,
      indexes: [
        {
          fields: ['doctorProfileId', 'slotDate'],
          name: 'availability_slots_doctor_date_idx',
        },
        {
          unique: true,
          fields: ['id', 'doctorProfileId'],
          name: 'availability_slots_id_doctor_unique_idx',
        },
      ],
      validate: {
        endIsAfterStart() {
          const start = timeToSeconds(this.startTime);
          const end = timeToSeconds(this.endTime);

          if (start !== null && end !== null && end <= start) {
            throw new Error('Availability slot end time must be later than start time.');
          }
        },
      },
    },
  );
}
