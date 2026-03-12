import { PrismaClient, UserRole } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Start seeding...')

  const hashedPassword = await bcrypt.hash('demo123', 10)

  const users = [
    {
      email: 'admin@hvac.com',
      name: 'Admin User',
      role: UserRole.ADMIN,
    },
    {
      email: 'manager@hvac.com',
      name: 'Project Manager',
      role: UserRole.PROJECT_MANAGER,
    },
    {
      email: 'inspector@hvac.com',
      name: 'Quality Inspector',
      role: UserRole.INSPECTOR,
    },
    {
      email: 'fabricator@hvac.com',
      name: 'Duct Fabricator',
      role: UserRole.FABRICATOR,
    },
    {
      email: 'installer@hvac.com',
      name: 'Duct Installer',
      role: UserRole.INSTALLER,
    },
    {
      email: 'client@hvac.com',
      name: 'Client Viewer',
      role: UserRole.VIEWER,
    },
  ]

  for (const user of users) {
    const upsertUser = await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: {
        email: user.email,
        name: user.name,
        password: hashedPassword,
        role: user.role,
      },
    })
    console.log(`Created/Updated user: ${upsertUser.name} (${upsertUser.role})`)
  }

  console.log('Seeding finished.')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
