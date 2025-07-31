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
  
  
  //console.log(JSON.stringify(parsed, null, 2));
  function parseRegexPartial(mot, regexStr) {
      console.log(mot)
  
      
  if(new RegExp(regexStr).test(mot)){
      return("Full Valid")
  }else{
      
  
    let res = '';
    let partialy=false
    const parsed = parseRegex(regexStr);
    for (elem in parsed) {
      if (parsed[elem].value == '^' || parsed[elem].value == '$') {
        res += parsed[elem].value;
      } else {
        res +=
          '(' +
          parsed[elem].value +
          (parsed[elem].quantifier ? parsed[elem].quantifier : '') +
          ')';
      }
      //console.log(res);
      if(new RegExp(res+("$")).test(mot)){
         partialy=true
         return "partialy"
  }
      
      //console.log(new RegExp(res).test('126/12/1992'));
    }
      
  }
  return "Invalid"
  }
  
  const regexStr = '^\\d{2}/\\d{2}/\\d{4}$';
  
  //console.log(parseRegexPartial('12/12/1992',regexStr))
  //console.log(parseRegexPartial('12/1',regexStr))
  //console.log(parseRegexPartial('12/12',regexStr))
  //console.log(new RegExp(res).test('126/12/1992'));
  
  
  function parseRegexPartial2(mot, regexStr) {
      console.log(mot)
    if (new RegExp(regexStr).test(mot)) {
      return "Full Valid";
    }
  
    let res = "";
    const parsed = parseRegex(regexStr);
  
    for (const elem of parsed) {
      const base = "("+elem.value+")";
      const quant = elem.quantifier;
      
      console.log(base)
      
  
      if (base === '^' || base === '$') {
        res += base;
        continue;
      }
      // Si pas de quantificateur, ajoute directement
      if (!quant || !quant.startsWith('{')) {
        res += `(${base}${quant || ""})`;
        if (new RegExp(res + "$").test(mot)) {
            
          return "Partialy";
        }
        continue;
      }
      
      // Traitement spécial pour les quantificateurs {n} ou {n,m}
      const quantMatch = quant.match(/^\{(\d*)?(,)?(\d*)?\}$/);
      if (quantMatch) {
        const min = quantMatch[1] ? parseInt(quantMatch[1], 10):0;
        const max = quantMatch[3] ? parseInt(quantMatch[3], 10) : min;
        const maxToTry = Math.min(max, mot.length); // évite de tester plus que la taille du mot
  
        for (let q = 1; q <= maxToTry; q++) {
          const tempQuant = `{${q}}`;
          
          const testRes = res + `(${base}${tempQuant})`;
          const regex = new RegExp(testRes + "$");
          if (regex.test(mot)) {
            return "Partialy";
          }
        }
  
        // On ajoute le quantifieur réel à res pour continuer
        res += `(${base}${quant})`;
      } else {
        // Fallback bizarre ou quantifieur mal formé
        res += `(${base}${quant})`;
      }
    }
  
    return "Invalid";
  }
  
  
  const regexStr2 = '^\\d{2}\\.\\d{4,}$';
  
  console.log(parseRegexPartial2('12.12',regexStr2))
  
  const regexStrPhone = '^0[1-9]( \\d{2}){4}$';
  
  console.log(JSON.stringify(parseRegex(regexStrPhone), null, 2));
  
  console.log(parseRegexPartial2('01 23 42 ', regexStrPhone)); // doit passer totalement
  
  const regexStrEmail = '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$';
  
  //console.log(parseRegexPartial2('userexample@test.com', regexStrEmail));          // total
  
  