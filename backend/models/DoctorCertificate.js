import { DataTypes } from 'sequelize';

const VERIFICATION_STATUSES = ['pending', 'verified', 'rejected'];

export default function defineDoctorCertificate(sequelize) {
  return sequelize.define(
    'DoctorCertificate',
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
      certificateName: {
        type: DataTypes.STRING(160),
        allowNull: false,
        validate: {
          notEmpty: true,
          len: [2, 160],
        },
      },
      certificateNumber: {
        type: DataTypes.STRING(120),
        allowNull: true,
      },
      issuingAuthority: {
        type: DataTypes.STRING(160),
        allowNull: true,
      },
      issuedOn: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      expiresOn: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      documentUrl: {
        type: DataTypes.STRING(2048),
        allowNull: false,
        validate: {
          is: /^\/uploads\/certificates\/[^/\\]+$/,
          len: [1, 2048],
        },
      },
      verificationStatus: {
        type: DataTypes.ENUM(...VERIFICATION_STATUSES),
        allowNull: false,
        defaultValue: 'pending',
        validate: {
          isIn: [VERIFICATION_STATUSES],
        },
      },
      reviewedByUserId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
    },
    {
      tableName: 'doctor_certificates',
      underscored: true,
      timestamps: true,
      indexes: [
        {
          fields: ['doctorProfileId'],
          name: 'doctor_certificates_profile_id_idx',
        },
        {
          fields: ['verificationStatus'],
          name: 'doctor_certificates_verification_status_idx',
        },
      ],
      validate: {
        expirationIsAfterIssue() {
          if (this.issuedOn && this.expiresOn && this.expiresOn < this.issuedOn) {
            throw new Error('Certificate expiry date must not precede its issue date.');
          }
        },
      },
    },
  );
}
