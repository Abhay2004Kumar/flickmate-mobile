import {prisma} from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || !session.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { currentPassword, newPassword } = body

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { success: false, error: 'Current password and new password are required' },
        { status: 400 }
      )
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 6 characters long' },
        { status: 400 }
      )
    }

    const user=await prisma.user.findUnique({where:{id:session.user.id},select:{password:true}})
    if(!user?.password||typeof currentPassword!=='string'||typeof newPassword!=='string'||Buffer.byteLength(newPassword)>72||!await bcrypt.compare(currentPassword,user.password))return NextResponse.json({success:false,error:'Check the password or use your sign-in provider.'},{status:400})
    await prisma.user.update({where:{id:session.user.id},data:{password:await bcrypt.hash(newPassword,12)}})
    return NextResponse.json({
      success: true,
      message: 'Password changed successfully'
    })
  } catch (error) {
    console.error('Password change error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to change password' },
      { status: 500 }
    )
  }
}