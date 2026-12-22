const targets = new Map([
  ['production', {project:'mokha-b4646', appId:'1:560076967747:web:03c7656a46d273368469f6', output:'dist/firebase'}],
  ['staging', {project:'mokha-staging-b4646', appId:'1:911754221140:web:41fdf10e82904a8fe03fc1', output:'dist/staging'}],
  ['development', {project:'demo-mokha', appId:'1:123456789:web:demo', output:'dist/development'}]
])

export function environment(name='production', project=process.env.GCLOUD_PROJECT) {
  const target=targets.get(name)
  if(!target || (project && project!==target.project))throw Error('Unknown or mismatched Firebase target')
  return {...target, name, local:name==='development', outbound:name==='production'}
}
