function parseRegex(regexStr) {
    let i = 0;
  
    function parseSequence() {
      const nodes = [];
  
      while (i < regexStr.length) {
        const char = regexStr[i];
  
        if (char === '(') {
          i++;
          // Vérifie groupe non capturant ?:, ?=, ?!, ?<, etc
          if (
            regexStr[i] === '?' &&
            ['=', '!', ':', '<'].includes(regexStr[i + 1])
          ) {
            // On ignore les groupes non capturants / assertions, on saute jusqu'à la fermeture
            i++; // skip ?
            i++; // skip suivant
            skipUntilMatchingParen();
            continue;
          }
          const groupNode = parseGroup();
          nodes.push(groupNode);
        } else if (char === '[') {
          const charClassNode = parseCharClass();
          nodes.push(charClassNode);
        } else if (char === ')' || char === ']') {
          // Fin de groupe ou classe, on remonte
          break;
        } else {
          // caractère simple, ou quantificateur
          const simpleNode = parseSimple();
          nodes.push(simpleNode);
        }
      }
  
      return nodes;
    }
  
    function parseGroup() {
      const start = i;
      const children = parseSequence();
  
      if (regexStr[i] === ')') {
        i++;
      } else {
        throw new Error('Parenthèse fermante manquante');
      }
  
      const groupContent = regexStr.slice(start, i - 1);
  
      const quantifier = parseQuantifier();
  
      return { type: 'group', value: groupContent, quantifier, children };
    }
  
    function parseCharClass() {
      const start = i;
      i++; // saute '['
      let escaped = false;
  
      while (i < regexStr.length) {
        if (!escaped && regexStr[i] === ']') break;
        if (regexStr[i] === '\\' && !escaped) escaped = true;
        else escaped = false;
        i++;
      }
  
      if (regexStr[i] !== ']') throw new Error('Classe de caractères non fermée');
      i++; // saute ']'
  
      const charClassValue = regexStr.slice(start, i);
      const quantifier = parseQuantifier();
  
      return { type: 'charClass', value: charClassValue, quantifier };
    }
  
    function parseSimple() {
      let value = regexStr[i++];
      // Peut être échappé
      if (value === '\\' && i < regexStr.length) {
        value += regexStr[i++];
      }
  
      const quantifier = parseQuantifier();
  
      return { type: 'char', value, quantifier };
    }
  
    function parseQuantifier() {
      if (i >= regexStr.length) return null;
  
      const c = regexStr[i];
  
      if (c === '*' || c === '+' || c === '?') {
        i++;
        return c;
      }
      if (c === '{') {
        let start = i;
        i++;
        while (i < regexStr.length && regexStr[i] !== '}') {
          i++;
        }
        if (regexStr[i] === '}') {
          i++;
          return regexStr.slice(start, i);
        } else {
          throw new Error('Quantificateur {} mal formé');
        }
      }
      return null;
    }
  
    function skipUntilMatchingParen() {
      let depth = 1;
      while (i < regexStr.length && depth > 0) {
        if (regexStr[i] === '\\') {
          i += 2; // échappé, on saute 2 caractères
          continue;
        }
        if (regexStr[i] === '(') depth++;
        else if (regexStr[i] === ')') depth--;
        i++;
      }
    }
  
    return parseSequence();
  }
  
  
  //const regexStr = '^\\d{2}/\\d{2}/\\d{4}$';
  
  function parseRegexPartial2(mot, regexStr){
      console.log(mot)
    if (new RegExp(regexStr).test(mot)) {
      return "Full Valid";
    }
    console.log(JSON.stringify(parseRegex(regexStr), null, 2))
    return parseRegexRecursivePartial2(mot, parseRegex(regexStr))?"Partialy":"INVALID";
    
  }
  function splitByPipe(array) {
    const result = [];
    let group = [];
  
    for (const item of array) {
      if (item.value === '|') {
        if (group.length) result.push(group);
        group = [];
      } else {
        group.push(item);
      }
    }
  
    if (group.length) result.push(group); // ajoute le dernier groupe
  
    return result;
  }
  function parseRegexRecursivePartial2(mot, globalParsed) {
  
    let res = "";
    const splitOr=splitByPipe(globalParsed)
    for (const parsed of splitOr){
        
    for (const elem of parsed) {
      const base = "("+elem.value+")";
      let quant = elem.quantifier?elem.quantifier:'{1,1}';
      if(quant=='+'){quant='{1,Infinity}'}
      if(quant=='*'){quant='{0,Infinity}'}
      if(quant=='?'){quant='{0,1}'}
   
      
      if (base === '^' || base === '$') {
        res += base;
        continue;
      }
      // Si pas de quantificateur, ajoute directement
      
      
      // Traitement spécial pour les quantificateurs {n} ou {n,m}
      
      const quantMatch = quant.match(/^\{(\d*)?(,)?(\d*|Infinity)?\}$/);
         
      if (quantMatch) {
        const min = quantMatch[1] ? parseInt(quantMatch[1], 10):0;
        let max = quantMatch[3] ? parseInt(quantMatch[3], 10) : min;
        max=!Number.isNaN(max)?max:Number('Infinity')
        const maxToTry = Math.min(max, mot.length); // évite de tester plus que la taille du mot
      let testRes = res
        for (let q = 1; q <= maxToTry; q++) {
          const tempQuant = `{${q}}`;
          
          if(elem.children){
            const parsedTemp=parsed.slice(0,parsed.indexOf(elem))
            for(let tq=1;tq <= q; tq++){
            for(child in elem.children){
                parsedTemp.push(elem.children[child])
            }
            }
        if(parseRegexRecursivePartial2(mot,parsedTemp)) {return true}
       
        }
          
          testRes = res + `(${base}${tempQuant})`;
          
          const regex = new RegExp(testRes + "$");
          if (regex.test(mot)) {
             
            return true;
          }
        }
  
        // On ajoute le quantifieur réel à res pour continuer
        res += `(${base}${quant})`;
      } else {
        // Fallback bizarre ou quantifieur mal formé
        res += `(${base}${quant})`;
      }
    }
  //Fin de Code à rendre récursif
  }
    return false;
  }
  
  
  
  
  let regexStrInt = '^[+-]?(\\d+|\\d+\\.\\d{2})$';
   regexStrInt = '^(\\d\\.\\d{4,})|(\\d,(\\d{4,}|(-\\d{4,})))$';
  
  console.log(Number('Infinity')>10)
  console.log(parseRegexPartial2('1,-', regexStrInt));          // ❌ (pas un entier)