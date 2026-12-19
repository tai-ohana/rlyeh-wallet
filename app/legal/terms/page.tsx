import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '利用規約',
}

export default function TermsPage() {
  return (
    <article className="prose prose-sm dark:prose-invert max-w-none">
      <h1 className="text-2xl font-bold mb-2">利用規約</h1>
      <p className="text-sm text-muted-foreground mb-8">最終更新日：2026年4月29日</p>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">第1条（適用）</h2>
        <p className="text-sm text-muted-foreground leading-7">
          本利用規約（以下「本規約」）は、R'lyeh Wallet（以下「本サービス」）の利用に関する条件を定めるものです。
          ユーザーは本規約に同意のうえ、本サービスをご利用ください。
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">第2条（利用登録）</h2>
        <p className="text-sm text-muted-foreground leading-7">
          登録申請者が本規約に同意のうえ、所定の方法により利用登録を申請し、当サービスがこれを承認することで利用登録が完了します。
          以下に該当する場合、利用登録を拒否することがあります。
        </p>
        <ul className="list-disc list-inside text-sm text-muted-foreground mt-2 space-y-1">
          <li>虚偽の情報を登録した場合</li>
          <li>過去に本規約に違反したことがある場合</li>
          <li>その他、当サービスが不適切と判断した場合</li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">第3条（禁止事項）</h2>
        <p className="text-sm text-muted-foreground leading-7">ユーザーは以下の行為を行ってはなりません。</p>
        <ul className="list-disc list-inside text-sm text-muted-foreground mt-2 space-y-1">
          <li>法令または公序良俗に反する行為</li>
          <li>他のユーザーや第三者への誹謗中傷・嫌がらせ</li>
          <li>他者の著作権・肖像権その他の権利を侵害する行為</li>
          <li>本サービスの運営を妨害する行為</li>
          <li>スパム・広告・勧誘目的の投稿</li>
          <li>未成年者に有害なコンテンツの投稿</li>
          <li>その他、当サービスが不適切と判断する行為</li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">第4条（コンテンツの権利）</h2>
        <p className="text-sm text-muted-foreground leading-7">
          ユーザーが本サービスに投稿したセッション記録・画像・テキスト等のコンテンツの著作権はユーザー本人に帰属します。
          ただしユーザーは、本サービスがサービス提供に必要な範囲でコンテンツを複製・表示することを許諾するものとします。
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">第5条（サービスの変更・停止）</h2>
        <p className="text-sm text-muted-foreground leading-7">
          当サービスは、ユーザーへの事前通知なく、本サービスの内容を変更、または提供を停止することができます。
          これによってユーザーに生じた損害について、当サービスは責任を負いません。
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">第6条（免責事項）</h2>
        <p className="text-sm text-muted-foreground leading-7">
          当サービスは、本サービスに関してユーザーが被った損害について一切の責任を負いません。
          ユーザー間のトラブルについても同様です。
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">第7条（退会・アカウント削除）</h2>
        <p className="text-sm text-muted-foreground leading-7">
          ユーザーはいつでも退会できます。退会後は投稿したコンテンツが非公開となります。
          当サービスは禁止事項に違反したユーザーのアカウントを予告なく削除できます。
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">第8条（準拠法・管轄裁判所）</h2>
        <p className="text-sm text-muted-foreground leading-7">
          本規約は日本法に準拠します。本サービスに関する紛争は、東京地方裁判所を第一審の専属的合意管轄裁判所とします。
        </p>
      </section>
    </article>
  )
}
