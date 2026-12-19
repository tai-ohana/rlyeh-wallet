'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { fadeIn } from '@/lib/motion'

// transform や will-change を付けると、中の position: fixed（右サイドバー・モーダル）が
// 画面ではなくこの要素基準になって崩れるため、フェードだけにする
export default function DashboardTemplate({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      variants={fadeIn}
      initial="hidden"
      animate="visible"
    >
      {children}
    </motion.div>
  )
}
