import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requirePermission, handleAuthError } from '@/lib/auth-helpers'
import { Permission } from '@/lib/permissions'

// GET /api/dashboard/stats - Get dashboard statistics
export async function GET(request: NextRequest) {
  try {
    await requirePermission(Permission.DASHBOARD_VIEW)
    
    const searchParams = request.nextUrl.searchParams
    const projectId = searchParams.get('projectId')

    const projectFilter = projectId ? { projectId } : {}

    // Get total ducts count
    const totalDucts = await db.ducting.count({
      where: projectFilter
    })

    // Get installed ducts count
    const installedDucts = await db.ducting.count({
      where: {
        ...projectFilter,
        status: 'Installed'
      }
    })

    // Get total inspections count
    const totalInspections = await db.inspection.count({
      where: projectFilter
    })

    // Get completed (passed) inspections count
    const completedInspections = await db.inspection.count({
      where: {
        ...projectFilter,
        result: 'PASS'
      }
    })

    // Get total NCRs count
    const totalNCRs = await db.nCR.count({
      where: projectFilter
    })

    // Get open NCRs count
    const openNCRs = await db.nCR.count({
      where: {
        ...projectFilter,
        status: 'OPEN'
      }
    })

    // Get total welding records count
    const totalWeldingRecords = await db.weldingRecord.count({
      where: projectFilter
    })

    // Get pending inspections count
    const pendingInspections = await db.weldingRecord.count({
      where: {
        ...projectFilter,
        inspectionStatus: 'PENDING'
      }
    })

    // Get failed welding inspections count
    const failedWeldingInspections = await db.weldingRecord.count({
      where: {
        ...projectFilter,
        inspectionStatus: 'FAILED'
      }
    })

    // Get projects count (if no project filter)
    let totalProjects = 0
    let ongoingProjects = 0
    let completedProjects = 0

    if (!projectId) {
      totalProjects = await db.project.count()
      ongoingProjects = await db.project.count({
        where: { status: 'ONGOING' }
      })
      completedProjects = await db.project.count({
        where: { status: 'COMPLETED' }
      })
    }

    // Calculate installation progress
    const installationProgress = totalDucts > 0 ? (installedDucts / totalDucts) * 100 : 0

    // Calculate inspection completion rate
    const inspectionCompletionRate = totalInspections > 0
      ? (completedInspections / totalInspections) * 100
      : 0

    // Calculate NCR resolution rate
    const ncrResolutionRate = totalNCRs > 0
      ? ((totalNCRs - openNCRs) / totalNCRs) * 100
      : 0

    // Get ducts by area (for progress by area chart)
    const ductsByArea = await db.ducting.groupBy({
      by: ['area', 'status'],
      where: projectFilter,
      _count: {
        id: true
      }
    })

    // Group by area
    const areaProgress: Record<string, { total: number; installed: number }> = {}
    ductsByArea.forEach((item) => {
      if (!areaProgress[item.area]) {
        areaProgress[item.area] = { total: 0, installed: 0 }
      }
      areaProgress[item.area].total += item._count.id
      if (item.status === 'Installed') {
        areaProgress[item.area].installed += item._count.id
      }
    })

    // Get recent inspections (last 5)
    const recentInspections = await db.inspection.findMany({
      where: projectFilter,
      include: {
        project: {
          select: {
            id: true,
            name: true,
          }
        },
        ducting: {
          select: {
            id: true,
            tagNumber: true,
            area: true,
          }
        }
      },
      orderBy: {
        inspectionDate: 'desc'
      },
      take: 5
    })

    // Get recent NCRs (last 5)
    const recentNCRs = await db.nCR.findMany({
      where: projectFilter,
      include: {
        project: {
          select: {
            id: true,
            name: true,
          }
        }
      },
      orderBy: {
        raisedDate: 'desc'
      },
      take: 5
    })

    // Get upcoming deadlines (projects ending in next 30 days)
    const thirtyDaysFromNow = new Date()
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)

    const upcomingDeadlines = await db.project.findMany({
      where: {
        deadline: {
          lte: thirtyDaysFromNow,
          gte: new Date()
        },
        status: {
          in: ['PLANNING', 'ONGOING']
        }
      },
      orderBy: {
        deadline: 'asc'
      },
      take: 5
    })

    return NextResponse.json({
      summary: {
        totalDucts,
        installedDucts,
        totalInspections,
        completedInspections,
        totalNCRs,
        openNCRs,
        totalWeldingRecords,
        pendingInspections,
        failedWeldingInspections,
        totalProjects,
        ongoingProjects,
        completedProjects,
      },
      progress: {
        installationProgress: Math.round(installationProgress * 100) / 100,
        inspectionCompletionRate: Math.round(inspectionCompletionRate * 100) / 100,
        ncrResolutionRate: Math.round(ncrResolutionRate * 100) / 100,
      },
      areaProgress: Object.entries(areaProgress).map(([area, data]) => ({
        area,
        ...data,
        percentage: data.total > 0 ? Math.round((data.installed / data.total) * 100) : 0,
      })),
      recentInspections,
      recentNCRs,
      upcomingDeadlines,
    })
  } catch (error) {
    return handleAuthError(error)
  }
}
