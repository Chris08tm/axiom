// Re-export the shared cn helper so that components/ui/* imports of
// '../lib/utils' resolve correctly (they live in components/ui/).
export { cn } from '../../lib/utils';