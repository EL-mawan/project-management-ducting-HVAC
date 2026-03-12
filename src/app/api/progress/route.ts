import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requirePermission, handleAuthError } from '@/lib/auth-helpers'
import { Permission } from '@/lib/permissions'

// GET /api/progress - Get progress tracking data
export async function GET(request: NextRequest) {
  try {
    await requirePermission(Permission.PROGRESS_VIEW)
    
    const searchParams = request.nextUrl.searchParams
    const projectId = searchParams.get('projectId')

    const projectFilter = projectId ? { projectId } : {}

    // Get installation progress by area
    const ductsByArea = await db.ducting.groupBy({
      by: ['area', 'status'],
      where: projectFilter,
      _count: {
        id: true
      }
    })

    // Group and calculate progress by area
    const areaProgressMap = new Map<string, { total: number; installed: number; fabricated: number; pending: number }>()
    
    ductsByArea.forEach((item) => {
      if (!areaProgressMap.has(item.area)) {
        areaProgressMap.set(item.area, { total: 0, installed: 0, fabricated: 0, pending: 0 })
      }
      const data = areaProgressMap.get(item.area)!
      data.total += item._count.id
      if (item.status === 'Installed') data.installed += item._count.id
      else if (item.status === 'Fabricated') data.fabricated += item._count.id
      else if (item.status === 'Pending') data.pending += item._count.id
    })

    const areaProgress = Array.from(areaProgressMap.entries()).map(([area, data]) => ({
      area,
      ...data,
      percentage: data.total > 0 ? Math.round((data.installed / data.total) * 100) : 0,
    }))

    // Get weekly progress (last 8 weeks)
    const eightWeeksAgo = new Date()
    eightWeeksAgo.setDate(eightWeeksAgo.getDate() - 56)

    const weeklyDuctsInstalled = await db.ducting.groupBy({
      by: ['installationDate'],
      where: {
        ...projectFilter,
        installationDate: {
          gte: eightWeeksAgo,
          not: null
        },
        status: 'Installed'
      },
      _count: {
        id: true
      }
    })

    const weeklyInspections = await db.inspection.groupBy({
      by: ['inspectionDate'],
      where: {
        ...projectFilter,
        inspectionDate: {
          gte: eightWeeksAgo
        }
      },
      _count: {
        id: true
      }
    })

    // Group by week
    const weeklyProgress = []
    for (let i = 7; i >= 0; i--) {
      const weekStart = new Date()
      weekStart.setDate(weekStart.getDate() - (i * 7))
      weekStart.setHours(0, 0, 0, 0)
      
      const weekEnd = new Date(weekStart)
      weekEnd.setDate(weekEnd.getDate() + 7)

      const ductsInstalled = weeklyDuctsInstalled
        .filter(item => {
          const itemDate = new Date(item.installationDate!)
          return itemDate >= weekStart && itemDate < weekEnd
        })
        .reduce((sum, item) => sum + item._count.id, 0)

      const inspectionsDone = weeklyInspections
        .filter(item => {
          const itemDate = new Date(item.inspectionDate)
          return itemDate >= weekStart && itemDate < weekEnd
        })
        .reduce((sum, item) => sum + item._count.id, 0)

      const weekNumber = Math.ceil(weekStart.getDate() / 7)
      const weekLabel = `Week ${weekNumber} (${weekStart.toLocaleString('default', { month: 'short', day: 'numeric' })})`

      weeklyProgress.push({
        week: weekLabel,
        weekStart,
        weekEnd,
        ductsInstalled,
        inspectionsDone,
      })
    }

    // Get overall project status
    const totalDucts = await db.ducting.count({ where: projectFilter })
    const installedDucts = await db.ducting.count({
      where: { ...projectFilter, status: 'Installed' }
    })
    const totalInspections = await db.inspection.count({ where: projectFilter })
    const passedInspections = await db.inspection.count({
      where: { ...projectFilter, result: 'PASS' }
    })
    const failedInspections = await db.inspection.count({
      where: { ...projectFilter, result: 'FAIL' }
    })
    const totalNCRs = await db.nCR.count({ where: projectFilter })
    const openNCRs = await db.nCR.count({
      where: { ...projectFilter, status: 'OPEN' }
    })
    const closedNCRs = await db.nCR.count({
      where: { ...projectFilter, status: 'CLOSED' }
    })

    // Get welding inspection status
    const totalWeldingRecords = await db.weldingRecord.count({ where: projectFilter })
    const passedWelding = await db.weldingRecord.count({
      where: { ...projectFilter, inspectionStatus: 'PASSED' }
    })
    const failedWelding = await db.weldingRecord.count({
      where: { ...projectFilter, inspectionStatus: 'FAILED' }
    })
    const pendingWelding = await db.weldingRecord.count({
      where: { ...projectFilter, inspectionStatus: 'PENDING' }
    })

    return NextResponse.json({
      areaProgress,
      weeklyProgress,
      overallStatus: {
        totalDucts,
        installedDucts,
        totalInspections,
        passedInspections,
        failedInspections,
        totalNCRs,
        openNCRs,
        closedNCRs,
        totalWeldingRecords,
        passedWelding,
        failedWelding,
        pendingWelding,
        overallProgress: totalDucts > 0 ? Math.round((installedDucts / totalDucts) * 100) : 0,
        inspectionPassRate: totalInspections > 0 ? Math.round((passedInspections / totalInspections) * 100) : 0,
        weldingPassRate: totalWeldingRecords > 0 ? Math.round((passedWelding / totalWeldingRecords) * 100) : 0,
        ncrResolutionRate: totalNCRs > 0 ? Math.round((closedNCRs / totalNCRs) * 100) : 0,
      }
    })
  } catch (error) {
    return handleAuthError(error)
  }
}
