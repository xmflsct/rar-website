import type { LoaderFunctionArgs } from 'react-router'
import { data as routeData } from 'react-router'
import { gql } from 'graphql-request'
import { Navigation } from '~/layout/navigation'
import { getCloudflareContext } from './cloudflare'
import { graphqlRequest, isPreviewRequest, Page, PAGE_CONTENT_LINKS } from './contentful'

export let kved: boolean | undefined = undefined

const getEnv = (context: LoaderFunctionArgs['context']) => getCloudflareContext(context)?.env

const getAllPages = async (
  context: LoaderFunctionArgs['context'],
  request?: Request
): Promise<{
  navs: Navigation[]
  pages: Page[]
}> => {
  const env = getEnv(context)
  const preview = isPreviewRequest(request)

  const fetchPages = async () =>
    await graphqlRequest<{
      pages: { items: Page[] }
    }>({
      context,
      request,
      query: gql`
        ${PAGE_CONTENT_LINKS}
        query Pages($preview: Boolean) {
          pages: pageCollection(preview: $preview, limit: 6, order: priority_ASC) {
            items {
              sys {
                publishedAt
              }
              priority
              name
              slug
              content {
                json
                ...PageContentLinks
              }
            }
          }
        }
      `
    })

  const KV = (preview ? env?.RAR_WEBSITE_PREVIEW : env?.RAR_WEBSITE) as KVNamespace | undefined
  if (preview && !KV) {
    throw routeData('Missing RAR_WEBSITE_PREVIEW', { status: 500 })
  }
  let data:
    | {
      pages: {
        items: Page[]
      }
    }
    | null
    | undefined

  if (KV === undefined) {
    kved = false
    data = await fetchPages()
  } else {
    data = await KV.get(`data`, { type: 'json' })
    if (!data) {
      kved = false
      data = await fetchPages()

      await KV.put(`data`, JSON.stringify(data), { expirationTtl: 60 * 60 })
    } else {
      kved = true
    }
  }

  const navs = data.pages.items.map(page => ({ name: page.name, slug: page.slug }))

  return { navs, pages: data.pages.items }
}

export { getAllPages }
