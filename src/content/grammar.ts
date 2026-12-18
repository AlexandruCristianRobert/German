import { grammarIndex, type GrammarTopic } from '../grammarIndex'
import { grammarAlltag } from './grammarAlltag'
import { grammarCode } from './grammarCode'
import { grammarAzure } from './grammarAzure'

const drills=[...grammarAlltag,...grammarCode,...grammarAzure]
export const grammar=grammarIndex.map(meta=>({...drills.find(d=>d.id===meta.id)!,...meta}))
export type GrammarItem=typeof grammar[number]
export const findGrammar=(id?:string)=>grammar.find(d=>d.id===id)

export const grammarNotes:Record<GrammarTopic,{tip:string;example:string;terms:string;preview:string}>={
  relativ:{
    preview:'der, deren, mit denen',
    tip:'Geschlecht und Zahl kommen vom Bezugswort. Den Fall bestimmst du im Relativsatz. Achte auch auf die Präposition.',
    example:'Die Nachbarin, der ich helfe, hat zwei Kinder. Das sind die Kinder, mit denen wir spielen.',
    terms:'Relativpronomen Dativ Akkusativ Genitiv Nebensatz wem dessen deren',
  },
  praep:{
    preview:'sich freuen auf oder über',
    tip:'Lerne ein Verb zusammen mit seiner Präposition und dem Fall. Die Bedeutung kann sich mit der Präposition ändern.',
    example:'Ich freue mich auf die Reise im Juni. Ich freue mich über dein Geschenk.',
    terms:'Präpositionen Dativ Akkusativ Rektion feste Verbindung',
  },
  endung:{
    preview:'frischer Kaffee, mit frischem Kaffee',
    tip:'Prüfe zuerst Fall, Geschlecht und Zahl. Zeigt der Artikel diese Merkmale schon, braucht das Adjektiv oft nur -e oder -en.',
    example:'Wir suchen frischen Kaffee. Mit frischem Kaffee geht es besser. Ich mag den frischen Kaffee.',
    terms:'Deklination schwach stark gemischt Dativ Akkusativ Genitiv Plural',
  },
  satz:{
    preview:'obwohl, sobald, je … desto',
    tip:'Im Aussagesatz steht das konjugierte Verb an zweiter Stelle. Auch ein ganzer Nebensatz kann die erste Stelle besetzen.',
    example:'Weil es regnet, bleiben wir hier. Wir bleiben hier, weil es regnet.',
    terms:'Verbposition Wortstellung Satzklammer Inversion Hauptsatz Nebensatz',
  },
  konjunktiv:{
    preview:'hätte, wäre, würde',
    tip:'Für eine irreale Vergangenheit brauchst du „hätte“ oder „wäre“ mit dem Partizip II. Mit einem Modalverb stehen oft zwei Infinitive.',
    example:'Hätte ich das früher gewusst, wäre ich mitgekommen. Ich hätte dir helfen können.',
    terms:'Bedingung Vergangenheit höflich Modalverben Irrealis Wunsch',
  },
  passiv:{
    preview:'wird geprüft, ist geprüft worden',
    tip:'Das Vorgangspassiv beschreibt, was geschieht. Es wird mit „werden“ und dem Partizip II gebildet. Im Perfekt heißt es „worden“.',
    example:'Die Tür wird gerade geöffnet. Sie ist eben geöffnet worden. Jetzt ist sie offen.',
    terms:'Vorgangspassiv Zustandspassiv worden Partizip Perfekt Modalverb',
  },
  infinitiv:{
    preview:'aufzustehen oder zu erreichen',
    tip:'Bei trennbaren Verben steht „zu“ zwischen Vorsilbe und Verbstamm. Bei untrennbaren Verben steht es vor dem Infinitiv.',
    example:'Ich versuche, früher aufzustehen, um den Zug zu erreichen.',
    terms:'Infinitivgruppe trennbare Verben um zu ohne zu',
  },
  bezug:{
    preview:'worauf, davon, damit',
    tip:'Für Dinge und Sachverhalte kombinierst du oft da- oder wo- mit einer Präposition. Vor einem Vokal tritt ein r dazwischen. Bei Personen fragst du mit Präposition und Pronomen.',
    example:'Worauf wartest du? Auf den Bus. Auf wen wartest du? Auf meinen Bruder.',
    terms:'da-Komposita wo-Komposita darauf woran davon Verweis',
  },
}
