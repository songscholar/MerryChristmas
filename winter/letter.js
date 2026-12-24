import defaults from '../letter.json'

// Keep personal edits out of version control. No remote requests or HTML input.
const overrides = import.meta.glob('../letter.local.json', {eager:true, import:'default'})
const local = overrides['../letter.local.json']
const fields = {
  envelope:['.address',8],
  salutation:['#dear',11],
  message:['#note .message',85],
  closing:['#note .closing',24],
  signature:['#note .signed span',11],
  greeting:['#wish h1',9],
  wish:['#wish p',21]
}

export function writeLetter(){
  for(const [key,[selector,limit]] of Object.entries(fields)){
    const raw=local?.[key] ?? defaults[key]
    const value=typeof raw==='string' ? raw.trim() : ''
    const lines=key==='message' ? 5 : 1
    if(!value || [...value].length>limit || value.split(/\r\n?|\n/).length>lines){
      throw new Error(`请检查 ${key}，需要 1 到 ${limit} 个字符，最多 ${lines} 行。`)
    }
    document.querySelector(selector).textContent=value
  }
  const year=local?.year ?? defaults.year
  if(!Number.isInteger(year)||year<1000||year>9999)throw new Error('year 需要四位数字')
  const date=document.querySelector('.date time')
  date.dateTime=year+'-12-25'
  date.firstChild.textContent=year+' '
  document.querySelector('.imprint').lastChild.textContent=' '+year
  const address=document.querySelector('.address').textContent
  document.title=address+' · '+document.querySelector('#wish h1').textContent
  document.querySelector('#post').setAttribute('aria-label',address)
  document.querySelector('#unseal').setAttribute('aria-label','拆开信封，'+address)
}
