import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server'
import { prisma } from './db'

const rpID = process.env.WEBAUTHN_RP_ID || 'localhost'
const rpName = process.env.WEBAUTHN_RP_NAME || 'Auth System'
const origin = process.env.WEBAUTHN_ORIGIN || 'http://localhost:3000'

export async function generatePasskeyRegistrationOptions(userId: string, userEmail: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { passkeys: true }
  })

  if (!user) {
    throw new Error('User not found')
  }

  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userID: userId,
    userName: userEmail,
    userDisplayName: `${user.firstName} ${user.lastName}`,
    attestationType: 'none',
    authenticatorSelection: {
      authenticatorAttachment: 'platform',
      userVerification: 'preferred',
      residentKey: 'preferred',
    },
    supportedAlgorithmIDs: [-7, -257],
  })

  return options
}

export async function verifyPasskeyRegistration(
  userId: string,
  response: any,
  expectedChallenge: string
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { passkeys: true }
  })

  if (!user) {
    throw new Error('User not found')
  }

  const verification = await verifyRegistrationResponse({
    response,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
  })

  if (verification.verified && verification.registrationInfo) {
    const { credentialID, credentialPublicKey, counter } = verification.registrationInfo

    await prisma.passkey.create({
      data: {
        userId,
        credentialId: Buffer.from(credentialID).toString('base64url'),
        publicKey: Buffer.from(credentialPublicKey).toString('base64url'),
        counter,
        transports: response.response.transports || [],
        name: 'New Device',
      },
    })
  }

  return verification
}

export async function generatePasskeyAuthOptions(email?: string) {
  const options = await generateAuthenticationOptions({
    rpID,
    allowCredentials: email ? await getCredentialsForEmail(email) : undefined,
    userVerification: 'preferred',
  })

  return options
}

export async function verifyPasskeyAuthentication(
  response: any,
  expectedChallenge: string
) {
  const credentialId = response.id
  const passkey = await prisma.passkey.findUnique({
    where: { credentialId },
    include: { user: { include: { emails: true } } }
  })

  if (!passkey) {
    throw new Error('Passkey not found')
  }

  const verification = await verifyAuthenticationResponse({
    response,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    authenticator: {
      credentialID: Buffer.from(passkey.credentialId, 'base64url'),
      credentialPublicKey: Buffer.from(passkey.publicKey, 'base64url'),
      counter: passkey.counter,
    },
  })

  if (verification.verified) {
    // Update counter and last used
    await prisma.passkey.update({
      where: { id: passkey.id },
      data: {
        counter: verification.authenticationInfo.newCounter,
        lastUsed: new Date(),
      },
    })
  }

  return { verification, user: passkey.user }
}

async function getCredentialsForEmail(email: string) {
  const user = await prisma.user.findFirst({
    where: {
      emails: {
        some: { email }
      }
    },
    include: { passkeys: true }
  })

  if (!user) return []

  return user.passkeys.map(passkey => ({
    id: passkey.credentialId,
    type: 'public-key' as const,
    transports: passkey.transports,
  }))
}
