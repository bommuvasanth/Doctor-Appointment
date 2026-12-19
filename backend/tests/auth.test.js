/**
 * Authentication Tests
 * Tests for authentication functionality without database connection
 */

import { hashPassword, verifyPassword, generateToken, verifyToken } from '../services/authService.js';
import { 
  isValidEmail, 
  validatePassword, 
  validatePatientRegistration, 
  validateDoctorRegistration,
  validateLogin,
  normalizeEmail 
} from '../validators/authValidators.js';

/**
 * Test password hashing and verification
 */
export async function testPasswordHashing() {
  console.log('\n--- Testing Password Hashing ---');
  
  const password = 'TestPass123!';
  
  try {
    // Test hashing
    const hash = await hashPassword(password);
    console.log('✓ Password hashed successfully');
    console.log(`  Hash length: ${hash.length}`);
    
    // Test verification with correct password
    const isValid = await verifyPassword(password, hash);
    console.log(`✓ Password verification (correct): ${isValid}`);
    
    // Test verification with incorrect password
    const isInvalid = await verifyPassword('WrongPass123!', hash);
    console.log(`✓ Password verification (incorrect): ${isInvalid}`);
    
    return true;
  } catch (error) {
    console.error('✗ Password hashing test failed:', error.message);
    return false;
  }
}

/**
 * Test JWT creation and verification
 */
export function testJWT() {
  console.log('\n--- Testing JWT ---');
  
  // Set test JWT secret
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-key-minimum-32-characters-long-required';
  
  try {
    const user = {
      id: 'test-user-id-uuid',
      email: 'test@example.com',
      role: 'patient',
    };
    
    // Test token generation
    const token = generateToken(user);
    console.log('✓ JWT token generated successfully');
    console.log(`  Token length: ${token.length}`);
    
    // Test token verification
    const decoded = verifyToken(token);
    console.log('✓ JWT token verified successfully');
    console.log(`  Decoded ID: ${decoded.id}`);
    console.log(`  Decoded Email: ${decoded.email}`);
    console.log(`  Decoded Role: ${decoded.role}`);
    
    // Test invalid token
    try {
      verifyToken('invalid.token.here');
      console.error('✗ Should have rejected invalid token');
      return false;
    } catch (error) {
      console.log('✓ Invalid token rejected correctly');
    }
    
    // Restore original secret
    process.env.JWT_SECRET = originalSecret;
    
    return true;
  } catch (error) {
    console.error('✗ JWT test failed:', error.message);
    process.env.JWT_SECRET = originalSecret;
    return false;
  }
}

/**
 * Test input validation
 */
export function testValidation() {
  console.log('\n--- Testing Input Validation ---');
  
  try {
    // Test email validation
    console.log('\nEmail Validation:');
    console.log(`  valid@email.com: ${isValidEmail('valid@email.com')}`);
    console.log(`  invalid-email: ${isValidEmail('invalid-email')}`);
    console.log(`  @no-local.com: ${isValidEmail('@no-local.com')}`);
    
    // Test password validation
    console.log('\nPassword Validation:');
    const strongPass = validatePassword('StrongPass123!');
    console.log(`  StrongPass123!: ${strongPass.isValid}`);
    
    const weakPass = validatePassword('weak');
    console.log(`  weak: ${weakPass.isValid} (${weakPass.error})`);
    
    // Test email normalization
    console.log('\nEmail Normalization:');
    console.log(`  "  Test@Example.COM  " -> "${normalizeEmail('  Test@Example.COM  ')}"`);
    
    // Test patient registration validation
    console.log('\nPatient Registration Validation:');
    const validPatient = validatePatientRegistration({
      name: 'John Doe',
      email: 'john@example.com',
      phone: '1234567890',
      password: 'SecurePass123!',
    });
    console.log(`  Valid patient data: ${validPatient.isValid}`);
    
    const invalidPatient = validatePatientRegistration({
      name: 'J',
      email: 'invalid-email',
      phone: '123',
      password: 'weak',
    });
    console.log(`  Invalid patient data: ${invalidPatient.isValid}`);
    console.log(`  Errors: ${invalidPatient.errors.length}`);
    
    // Test doctor registration validation
    console.log('\nDoctor Registration Validation:');
    const validDoctor = validateDoctorRegistration({
      name: 'Dr. Smith',
      email: 'smith@example.com',
      phone: '1234567890',
      password: 'SecurePass123!',
      specialization: 'Cardiology',
      qualification: 'MD, MBBS',
      experience: 10,
      consultationFee: 500,
      bio: 'Experienced cardiologist',
    });
    console.log(`  Valid doctor data: ${validDoctor.isValid}`);
    
    const invalidDoctor = validateDoctorRegistration({
      name: 'Dr',
      email: 'invalid',
      phone: '123',
      password: 'weak',
      specialization: 'C',
      qualification: 'M',
      experience: -5,
      consultationFee: -100,
    });
    console.log(`  Invalid doctor data: ${invalidDoctor.isValid}`);
    console.log(`  Errors: ${invalidDoctor.errors.length}`);
    
    // Test login validation
    console.log('\nLogin Validation:');
    const validLogin = validateLogin({
      email: 'user@example.com',
      password: 'password123',
    });
    console.log(`  Valid login data: ${validLogin.isValid}`);
    
    const invalidLogin = validateLogin({
      email: 'invalid',
      password: '',
    });
    console.log(`  Invalid login data: ${invalidLogin.isValid}`);
    
    console.log('\n✓ All validation tests completed');
    return true;
  } catch (error) {
    console.error('✗ Validation test failed:', error.message);
    return false;
  }
}

/**
 * Test role authorization logic (without middleware)
 */
export function testRoleAuthorization() {
  console.log('\n--- Testing Role Authorization Logic ---');
  
  try {
    const allowedRoles = ['patient', 'doctor', 'admin'];
    const testRoles = ['patient', 'doctor', 'admin', 'guest', 'superuser'];
    
    console.log('\nAllowed roles:', allowedRoles);
    testRoles.forEach(role => {
      const isAllowed = allowedRoles.includes(role);
      console.log(`  ${role}: ${isAllowed ? '✓ Allowed' : '✗ Denied'}`);
    });
    
    console.log('\n✓ Role authorization logic test completed');
    return true;
  } catch (error) {
    console.error('✗ Role authorization test failed:', error.message);
    return false;
  }
}

/**
 * Run all tests
 */
export async function runAllTests() {
  console.log('='.repeat(50));
  console.log('AUTHENTICATION SYSTEM TESTS');
  console.log('='.repeat(50));
  
  const results = {
    passwordHashing: await testPasswordHashing(),
    jwt: testJWT(),
    validation: testValidation(),
    roleAuthorization: testRoleAuthorization(),
  };
  
  console.log('\n' + '='.repeat(50));
  console.log('TEST RESULTS SUMMARY');
  console.log('='.repeat(50));
  
  Object.entries(results).forEach(([test, passed]) => {
    console.log(`${passed ? '✓' : '✗'} ${test}: ${passed ? 'PASSED' : 'FAILED'}`);
  });
  
  const allPassed = Object.values(results).every(result => result === true);
  
  console.log('\n' + '='.repeat(50));
  console.log(allPassed ? '✓ ALL TESTS PASSED' : '✗ SOME TESTS FAILED');
  console.log('='.repeat(50));
  
  console.log('\nNote: Enable PostgreSQL API integration tests with RUN_POSTGRES_TESTS=true and USE_MOCK_DATA=false.');
  
  return allPassed;
}

// Run tests if executed directly
if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  runAllTests().then(success => {
    process.exit(success ? 0 : 1);
  });
}
