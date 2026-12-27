import { useState } from 'react'
import { LztButtonReact } from '@lzt/lit-components/react/button'
import { LztOptionReact } from '@lzt/lit-components/react/option'
import { LztSelectReact } from '@lzt/lit-components/react/select'
import styles from './App.module.css'

function App() {
  const [buttonClicks, setButtonClicks] = useState(0)
  const [selectedValue, setSelectedValue] = useState('')

  const handleButtonClick = () => {
    setButtonClicks(prev => prev + 1)
  }

  return (
    <div className={styles.app}>
      <div className={styles.container}>
        <h1 className={styles.title}>
          LZT UI Components in React
        </h1>

        <div className={styles.sections}>
          {/* Button Section */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              Button Component
            </h2>
            <p className={styles.sectionText}>
              Clicks: <span className={styles.valueHighlight}>{buttonClicks}</span>
            </p>
            <div className={styles.buttonGroup}>
              <LztButtonReact variant="solid" tone="accent" onClick={handleButtonClick}>
                Primary Button
              </LztButtonReact>
              <LztButtonReact onClick={handleButtonClick}>
                Default Button
              </LztButtonReact>
              <LztButtonReact variant="ghost" onClick={handleButtonClick}>
                Ghost Button
              </LztButtonReact>
              <LztButtonReact variant="outline" tone="danger" onClick={handleButtonClick}>
                Danger Button
              </LztButtonReact>
              <LztButtonReact disabled>
                Disabled Button
              </LztButtonReact>
            </div>
          </section>

          {/* Select Section */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              Select Component
            </h2>
            <p className={styles.sectionText}>
              Selected value:{' '}
              <span className={styles.valueHighlight}>
                {selectedValue || 'None'}
              </span>
            </p>
            <LztSelectReact
              label="Option"
              placeholder="Select an option"
              onChange={event => setSelectedValue(event.currentTarget.value)}
            >
              <LztOptionReact value="option1">
                Option 1
              </LztOptionReact>
              <LztOptionReact value="option2">
                Option 2
              </LztOptionReact>
              <LztOptionReact value="option3">
                Option 3
              </LztOptionReact>
              <LztOptionReact value="option4">
                Option 4
              </LztOptionReact>
            </LztSelectReact>
          </section>

          {/* Info Section */}
          <section className={styles.infoSection}>
            <h3 className={styles.infoTitle}>
              About This Demo
            </h3>
            <p className={styles.infoText}>
              This React application uses React-wrapped Web Components built with Lit.
              The components provide proper TypeScript types and React-friendly event handling.
              Web Components have their styles encapsulated internally using Shadow DOM.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}

export default App
